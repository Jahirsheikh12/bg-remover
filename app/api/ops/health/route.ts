import { NextResponse } from "next/server";
import { makeFunctionReference } from "convex/server";
import { createConvexAdminClient } from "@/lib/server/convex-admin";

export const runtime = "nodejs";

const processingHealthRef = makeFunctionReference<
  "query",
  Record<string, never>,
  { ok: boolean; service: string; timestamp: number }
>("processing:health");

function requiredEnvStatus() {
  return {
    convexUrl: Boolean(process.env.NEXT_PUBLIC_CONVEX_URL),
    convexAdminKey: Boolean(process.env.CONVEX_ADMIN_KEY),
    workerUrl: Boolean(process.env.PROCESSOR_WORKER_URL),
    inngestEventKey: Boolean(process.env.INNGEST_EVENT_KEY),
    inngestSigningKey: Boolean(process.env.INNGEST_SIGNING_KEY),
  };
}

async function workerHealthCheck() {
  const workerBase = process.env.PROCESSOR_WORKER_URL;
  if (!workerBase) {
    return { ok: false, reason: "PROCESSOR_WORKER_URL is missing" };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8_000);
  try {
    const response = await fetch(`${workerBase.replace(/\/$/, "")}/health`, {
      method: "GET",
      signal: controller.signal,
    });
    const body = await response.text();
    return {
      ok: response.ok,
      status: response.status,
      body: body.slice(0, 400),
    };
  } catch (error) {
    return {
      ok: false,
      reason: error instanceof Error ? error.message : "Worker health request failed",
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function GET() {
  const env = requiredEnvStatus();
  const convexOkByEnv = env.convexUrl && env.convexAdminKey;

  let convexHealth: { ok: boolean; service: string; timestamp: number } | null = null;
  let convexError: string | null = null;
  if (convexOkByEnv) {
    try {
      const client = createConvexAdminClient();
      convexHealth = await client.query(processingHealthRef, {});
    } catch (error) {
      convexError =
        error instanceof Error ? error.message : "Failed to query Convex health check";
    }
  }

  const worker = await workerHealthCheck();
  const ok =
    Object.values(env).every(Boolean) &&
    Boolean(convexHealth?.ok) &&
    worker.ok === true;

  return NextResponse.json(
    {
      ok,
      checks: {
        env,
        convex: convexHealth ?? { ok: false, error: convexError ?? "Not checked" },
        worker,
      },
    },
    { status: ok ? 200 : 503 }
  );
}
