import {
  anyApi,
  httpActionGeneric,
  httpRouter,
  mutationGeneric,
} from "convex/server";
import { v, type GenericId as Id } from "convex/values";
import { createHmac, timingSafeEqual } from "node:crypto";
import { createAuth, authComponent } from "./auth";
import { logError, logInfo, makeRequestId } from "./logging";

const http = httpRouter();
const httpAction = httpActionGeneric;
const mutation = mutationGeneric;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not configured`);
  return value;
}

function hmacSha256(secret: string, payload: string): string {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

function timingSafeEqualHex(left: string, right: string): boolean {
  const a = Buffer.from(left, "hex");
  const b = Buffer.from(right, "hex");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export const registerWorkerReplay = mutation({
  args: {
    replayKey: v.string(),
    windowStart: v.number(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("rate_limits")
      // @ts-expect-error Generic builder does not infer index range helpers.
      .withIndex("byKeyWindow", (q) =>
        q.eq("key", args.replayKey).eq("windowStart", args.windowStart)
      )
      .unique();

    if (existing) {
      throw new Error("Replay detected");
    }

    await ctx.db.insert("rate_limits", {
      key: args.replayKey,
      windowStart: args.windowStart,
      count: 1,
    });
  },
});

const dodoWebhookHandler = httpAction(async (ctx, request) => {
  try {
    const rawBody = await request.text();
    const webhookId = request.headers.get("webhook-id") ?? "";
    const webhookSignature = request.headers.get("webhook-signature") ?? "";
    const webhookTimestamp = request.headers.get("webhook-timestamp") ?? "";

    await ctx.runAction(anyApi.billing.processDodoWebhook, {
      rawBody,
      webhookId,
      webhookSignature,
      webhookTimestamp,
    });

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Webhook processing failed";
    logError("dodo_webhook_error", {
      requestId: makeRequestId("dodo"),
      error: message,
    });
    return new Response(JSON.stringify({ error: message }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  }
});

const workerResultHandler = httpAction(async (ctx, request) => {
  try {
    const timestamp = request.headers.get("x-worker-timestamp") ?? "";
    const signature = request.headers.get("x-worker-signature") ?? "";
    const rawBody = await request.text();

    if (!timestamp || !signature) {
      return new Response(JSON.stringify({ error: "Missing signature headers" }), {
        status: 401,
        headers: { "content-type": "application/json" },
      });
    }

    const now = Date.now();
    const ts = Number(timestamp);
    if (!Number.isFinite(ts) || Math.abs(now - ts) > 5 * 60 * 1000) {
      return new Response(JSON.stringify({ error: "Timestamp outside tolerance" }), {
        status: 401,
        headers: { "content-type": "application/json" },
      });
    }

    const secret = requireEnv("WORKER_CALLBACK_SECRET");
    const expected = hmacSha256(secret, `${timestamp}.${rawBody}`);
    if (!timingSafeEqualHex(signature, expected)) {
      return new Response(JSON.stringify({ error: "Invalid callback signature" }), {
        status: 401,
        headers: { "content-type": "application/json" },
      });
    }

    const replayWindow = Math.floor(ts / 60_000) * 60_000;
    await ctx.runMutation(anyApi.http.registerWorkerReplay, {
      replayKey: `worker:${signature}`,
      windowStart: replayWindow,
    });

    const payload = JSON.parse(rawBody) as {
      jobId: string;
      status: "processing" | "succeeded" | "failed";
      outputKey?: string;
      error?: string;
      imageWidth?: number;
      imageHeight?: number;
      requestId?: string;
    };

    if (payload.status === "processing") {
      await ctx.runMutation(anyApi.processing.markProcessingFromWorker, {
        jobId: payload.jobId as Id<"processing_jobs">,
        requestId: payload.requestId ?? makeRequestId("wrk"),
      });
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }

    await ctx.runMutation(anyApi.processing.finalizeJobFromWorker, {
      jobId: payload.jobId as Id<"processing_jobs">,
      status: payload.status,
      outputKey: payload.outputKey,
      error: payload.error,
      imageWidth: payload.imageWidth,
      imageHeight: payload.imageHeight,
      requestId: payload.requestId ?? makeRequestId("wrk"),
    });

    logInfo("worker_result_accepted", {
      requestId: payload.requestId ?? null,
      jobId: payload.jobId,
      status: payload.status,
    });

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Worker callback failed";
    logError("worker_result_error", {
      requestId: makeRequestId("wrk"),
      error: message,
    });
    return new Response(JSON.stringify({ error: message }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  }
});

authComponent.registerRoutes(http, createAuth);

http.route({
  path: "/webhooks/dodo",
  method: "POST",
  handler: dodoWebhookHandler,
});

http.route({
  path: "/worker/job-result",
  method: "POST",
  handler: workerResultHandler,
});

export default http;
