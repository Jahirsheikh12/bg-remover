import { anyApi, actionGeneric, mutationGeneric, queryGeneric } from "convex/server";
import { v, type GenericId as Id } from "convex/values";
import { createHmac } from "node:crypto";
import type { Plan } from "../lib/domain-types";
import { PLAN_LIMITS, monthKeyFromTimestamp } from "../lib/plans";
import { authComponent } from "./auth";
import { logError, logInfo, makeRequestId } from "./logging";
import { enforceRateLimit } from "./rate-limit";
import {
  buildResultKey,
  buildUploadKey,
  createSignedDownloadUrl,
  createSignedUploadUrl,
  deleteR2Objects,
  extensionFromFilename,
} from "./r2";

const action = actionGeneric;
const mutation = mutationGeneric;
const query = queryGeneric;

const JOB_RETENTION_MS = 60 * 60 * 1000;
const SIGNED_URL_TTL_SECONDS = 5 * 60;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not configured`);
  return value;
}

function hmacSha256Hex(secret: string, payload: string): string {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

type AuthCtx = Parameters<typeof authComponent.safeGetAuthUser>[0];

async function requireAuthUser(ctx: AuthCtx) {
  const authUser = await authComponent.safeGetAuthUser(ctx);
  if (!authUser) {
    throw new Error("Not authenticated");
  }
  return authUser;
}

function planLimit(plan: Plan): number {
  return PLAN_LIMITS[plan].imagesPerMonth;
}

export const createUploadTicket = mutation({
  args: {
    uploadKey: v.string(),
    userId: v.id("users"),
    expiresAt: v.number(),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("job_access_tokens", {
      userId: args.userId,
      kind: "upload",
      url: args.uploadKey,
      expiresAt: args.expiresAt,
      createdAt: Date.now(),
    });
  },
});

export const touchJobRateLimit = mutation({
  args: {
    userId: v.id("users"),
    bucket: v.string(),
  },
  handler: async (ctx, args) => {
    await enforceRateLimit(ctx, `${args.bucket}:${args.userId}`, 10, 60);
  },
});

export const getUploadUrl = action({
  args: {
    filename: v.string(),
    contentType: v.string(),
  },
  handler: async (ctx, args) => {
    await requireAuthUser(ctx);
    const userId = await ctx.runMutation(anyApi.auth.ensureCurrentUser, {});

    await ctx.runMutation(anyApi.processing.touchJobRateLimit, {
      userId,
      bucket: "upload",
    });

    const uploadToken = makeRequestId("upl");
    const ext = extensionFromFilename(args.filename, "png");
    const uploadKey = buildUploadKey(String(userId), uploadToken, ext);
    const expiresAt = Date.now() + SIGNED_URL_TTL_SECONDS * 1000;

    const uploadUrl = await createSignedUploadUrl({
      key: uploadKey,
      contentType: args.contentType,
      expiresInSeconds: SIGNED_URL_TTL_SECONDS,
    });

    await ctx.runMutation(anyApi.processing.createUploadTicket, {
      uploadKey,
      userId,
      expiresAt,
    });

    return {
      uploadUrl,
      uploadKey,
      uploadToken,
      expiresAt,
    };
  },
});

export const reserveAndCreateJob = mutation({
  args: {
    userId: v.id("users"),
    uploadKey: v.string(),
    contentType: v.string(),
    originalFilename: v.string(),
    requestId: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) throw new Error("User not found");

    const monthKey = monthKeyFromTimestamp(Date.now());
    const limit = planLimit(user.plan as Plan);

    const usageDoc = await ctx.db
      .query("monthly_usage")
      // @ts-expect-error Generic builder does not infer index range helpers.
      .withIndex("byUserMonth", (q) =>
        q.eq("userId", args.userId).eq("monthKey", monthKey)
      )
      .unique();

    const reservations = await ctx.db
      .query("usage_reservations")
      // @ts-expect-error Generic builder does not infer index range helpers.
      .withIndex("byUserMonth", (q) =>
        q.eq("userId", args.userId).eq("monthKey", monthKey)
      )
      .collect();

    const reservedCount = reservations.filter(
      (item: { status: string }) => item.status === "reserved"
    ).length;
    const usedCount = usageDoc?.used ?? 0;
    if (usedCount + reservedCount >= limit) {
      throw new Error("Monthly quota reached. Upgrade to continue processing.");
    }

    const now = Date.now();
    const reservationId = await ctx.db.insert("usage_reservations", {
      userId: args.userId,
      monthKey,
      status: "reserved",
      createdAt: now,
      updatedAt: now,
    });

    const jobId = await ctx.db.insert("processing_jobs", {
      userId: args.userId,
      status: "queued",
      reservationId,
      requestId: args.requestId,
      sourceUploadKey: args.uploadKey,
      sourceContentType: args.contentType,
      originalFilename: args.originalFilename,
      expiresAt: now + JOB_RETENTION_MS,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.patch(reservationId, {
      jobId,
      updatedAt: now,
    });

    return { jobId, reservationId };
  },
});

export const markDispatched = mutation({
  args: {
    jobId: v.id("processing_jobs"),
    workerJobId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.jobId, {
      status: "dispatched",
      workerJobId: args.workerJobId,
      updatedAt: Date.now(),
    });
  },
});

export const markProcessingFromWorker = mutation({
  args: {
    jobId: v.id("processing_jobs"),
    requestId: v.string(),
  },
  handler: async (ctx, args) => {
    const job = await ctx.db.get(args.jobId);
    if (!job) return;
    if (
      job.status === "succeeded" ||
      job.status === "failed" ||
      job.status === "expired"
    ) {
      return;
    }

    await ctx.db.patch(job._id, {
      status: "processing",
      startedAt: job.startedAt ?? Date.now(),
      updatedAt: Date.now(),
      requestId: args.requestId || job.requestId,
    });
  },
});

export const failAndReleaseReservation = mutation({
  args: {
    jobId: v.id("processing_jobs"),
    error: v.string(),
  },
  handler: async (ctx, args) => {
    const job = await ctx.db.get(args.jobId);
    if (!job) return;

    const now = Date.now();
    await ctx.db.patch(job._id, {
      status: "failed",
      error: args.error,
      finishedAt: now,
      updatedAt: now,
    });

    await ctx.db.patch(job.reservationId, {
      status: "released",
      reason: args.error,
      updatedAt: now,
    });
  },
});

export const createJob = action({
  args: {
    uploadKey: v.string(),
    contentType: v.string(),
    originalFilename: v.string(),
  },
  handler: async (ctx, args) => {
    await requireAuthUser(ctx);
    const userId = await ctx.runMutation(anyApi.auth.ensureCurrentUser, {});

    await ctx.runMutation(anyApi.processing.touchJobRateLimit, {
      userId,
      bucket: "job",
    });

    const requestId = makeRequestId("job");
    const { jobId } = await ctx.runMutation(anyApi.processing.reserveAndCreateJob, {
      userId,
      uploadKey: args.uploadKey,
      contentType: args.contentType,
      originalFilename: args.originalFilename,
      requestId,
    });

    const workerUrl = requireEnv("PROCESSOR_WORKER_URL");
    const dispatchSecret = requireEnv("PROCESSOR_DISPATCH_SECRET");
    const callbackSecret = requireEnv("WORKER_CALLBACK_SECRET");
    const convexSiteUrl = requireEnv("CONVEX_SITE_URL");
    const outputKey = buildResultKey(String(userId), String(jobId));

    try {
      const inputUrl = await createSignedDownloadUrl({
        key: args.uploadKey,
        expiresInSeconds: 15 * 60,
      });
      const outputUrl = await createSignedUploadUrl({
        key: outputKey,
        contentType: "image/png",
        expiresInSeconds: 15 * 60,
      });

      const payload = {
        requestId,
        jobId,
        userId,
        source: {
          key: args.uploadKey,
          url: inputUrl,
          contentType: args.contentType,
          filename: args.originalFilename,
        },
        output: {
          key: outputKey,
          url: outputUrl,
          contentType: "image/png",
        },
        callback: {
          url: `${convexSiteUrl}/worker/job-result`,
          secret: callbackSecret,
        },
      };

      const serialized = JSON.stringify(payload);
      const signature = hmacSha256Hex(dispatchSecret, serialized);
      const response = await fetch(`${workerUrl.replace(/\/$/, "")}/process`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-processor-signature": signature,
          "x-request-id": requestId,
        },
        body: serialized,
      });

      if (!response.ok) {
        const body = await response.text();
        throw new Error(`Worker dispatch failed (${response.status}): ${body}`);
      }

      const result = (await response.json().catch(() => ({}))) as {
        workerJobId?: string;
      };

      await ctx.runMutation(anyApi.processing.markDispatched, {
        jobId,
        workerJobId: result.workerJobId,
      });

      logInfo("job_dispatched", {
        requestId,
        jobId,
        userId,
        workerJobId: result.workerJobId ?? null,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to dispatch processing job";
      await ctx.runMutation(anyApi.processing.failAndReleaseReservation, {
        jobId,
        error: message,
      });
      logError("job_dispatch_failed", {
        requestId,
        jobId,
        userId,
        error: message,
      });
      throw new Error(message);
    }

    return { jobId };
  },
});

export const getOwnedJob = query({
  args: {
    jobId: v.id("processing_jobs"),
  },
  handler: async (ctx, args) => {
    const authUser = await requireAuthUser(ctx);
    const user = await ctx.db
      .query("users")
      .withIndex("byAuthUserId", (q) => q.eq("authUserId", authUser.id))
      .unique();
    if (!user) return null;

    const job = await ctx.db.get(args.jobId);
    if (!job || job.userId !== user._id) return null;
    return job;
  },
});

export const getJob = query({
  args: {
    jobId: v.id("processing_jobs"),
  },
  handler: async (ctx, args) => {
    const job = await ctx.runQuery(anyApi.processing.getOwnedJob, {
      jobId: args.jobId,
    });
    if (!job) {
      throw new Error("Job not found");
    }

    return {
      id: job._id,
      status: job.status,
      error: job.error,
      createdAt: job.createdAt,
      updatedAt: job.updatedAt,
      finishedAt: job.finishedAt,
      expiresAt: job.expiresAt,
      hasResult: Boolean(job.outputKey),
    };
  },
});

export const createDownloadTicket = mutation({
  args: {
    userId: v.id("users"),
    jobId: v.id("processing_jobs"),
    url: v.string(),
    expiresAt: v.number(),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("job_access_tokens", {
      userId: args.userId,
      jobId: args.jobId,
      kind: "download",
      url: args.url,
      expiresAt: args.expiresAt,
      createdAt: Date.now(),
    });
  },
});

export const getDownloadUrl = action({
  args: {
    jobId: v.id("processing_jobs"),
  },
  handler: async (ctx, args) => {
    const authUser = await requireAuthUser(ctx);
    const user = await ctx.runQuery(anyApi.auth.currentUser, {});
    if (!user?.id) {
      throw new Error("User profile not found");
    }

    const job = await ctx.runQuery(anyApi.processing.getOwnedJob, {
      jobId: args.jobId,
    });
    if (!job) {
      throw new Error("Job not found");
    }
    if (job.status !== "succeeded" || !job.outputKey) {
      throw new Error("Job output is not ready");
    }
    if (Date.now() > job.expiresAt) {
      throw new Error("Download expired. Files are retained for one hour only.");
    }

    const expiresAt = Date.now() + SIGNED_URL_TTL_SECONDS * 1000;
    const url = await createSignedDownloadUrl({
      key: job.outputKey,
      expiresInSeconds: SIGNED_URL_TTL_SECONDS,
    });

    await ctx.runMutation(anyApi.processing.createDownloadTicket, {
      userId: user.id,
      jobId: job._id,
      url,
      expiresAt,
    });

    logInfo("job_download_url_issued", {
      requestId: makeRequestId("dwl"),
      jobId: args.jobId,
      userId: user.id,
      authUserId: authUser.id,
    });

    return { url, expiresAt };
  },
});

export const finalizeJobFromWorker = mutation({
  args: {
    jobId: v.id("processing_jobs"),
    status: v.union(v.literal("succeeded"), v.literal("failed")),
    outputKey: v.optional(v.string()),
    error: v.optional(v.string()),
    imageWidth: v.optional(v.number()),
    imageHeight: v.optional(v.number()),
    requestId: v.string(),
  },
  handler: async (ctx, args) => {
    const job = await ctx.db.get(args.jobId);
    if (!job) {
      throw new Error("Job not found");
    }

    if (
      job.status === "succeeded" ||
      job.status === "failed" ||
      job.status === "expired"
    ) {
      return { status: job.status };
    }

    const now = Date.now();
    if (args.status === "succeeded") {
      await ctx.db.patch(job._id, {
        status: "succeeded",
        outputKey: args.outputKey ?? job.outputKey,
        imageWidth: args.imageWidth,
        imageHeight: args.imageHeight,
        finishedAt: now,
        updatedAt: now,
      });

      await ctx.db.patch(job.reservationId, {
        status: "consumed",
        updatedAt: now,
      });

      const user = await ctx.db.get(job.userId);
      if (user) {
        const monthKey = monthKeyFromTimestamp(now);
        const monthlyUsage = await ctx.db
          .query("monthly_usage")
          // @ts-expect-error Generic builder does not infer index range helpers.
          .withIndex("byUserMonth", (q) =>
            q.eq("userId", user._id).eq("monthKey", monthKey)
          )
          .unique();

        const limit = planLimit(user.plan as Plan);
        if (!monthlyUsage) {
          await ctx.db.insert("monthly_usage", {
            userId: user._id,
            monthKey,
            used: 1,
            limit,
            updatedAt: now,
          });
        } else {
          await ctx.db.patch(monthlyUsage._id, {
            used: monthlyUsage.used + 1,
            updatedAt: now,
          });
        }

        await ctx.db.patch(user._id, {
          imagesProcessed: (user.imagesProcessed ?? 0) + 1,
          updatedAt: now,
        });
      }
    } else {
      await ctx.db.patch(job._id, {
        status: "failed",
        error: args.error ?? "Worker processing failed",
        finishedAt: now,
        updatedAt: now,
      });

      await ctx.db.patch(job.reservationId, {
        status: "released",
        reason: args.error ?? "worker_failed",
        updatedAt: now,
      });
    }

    logInfo("worker_job_finalized", {
      requestId: args.requestId,
      jobId: args.jobId,
      status: args.status,
      userId: job.userId,
    });

    return { status: args.status };
  },
});

export const listExpiredJobs = query({
  args: {
    before: v.number(),
    limit: v.number(),
  },
  handler: async (ctx, args) => {
    const jobs = await ctx.db
      .query("processing_jobs")
      .withIndex("byExpiresAt", (q) => q.lt("expiresAt", args.before))
      .take(args.limit);

    return jobs.map((job) => ({
      _id: job._id,
      reservationId: job.reservationId,
      status: job.status,
      sourceUploadKey: job.sourceUploadKey,
      outputKey: job.outputKey,
    }));
  },
});

export const markExpiredAndRelease = mutation({
  args: {
    jobIds: v.array(v.id("processing_jobs")),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    for (const jobId of args.jobIds) {
      const job = await ctx.db.get(jobId);
      if (!job) continue;
      if (job.status === "expired") continue;

      await ctx.db.patch(job._id, {
        status: "expired",
        updatedAt: now,
      });

      const reservation = await ctx.db.get(job.reservationId);
      if (reservation?.status === "reserved") {
        await ctx.db.patch(reservation._id, {
          status: "released",
          reason: "retention_expired",
          updatedAt: now,
        });
      }
    }
  },
});

export const listExpiredAccessTokens = query({
  args: {
    before: v.number(),
    limit: v.number(),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("job_access_tokens")
      .withIndex("byExpiresAt", (q) => q.lt("expiresAt", args.before))
      .take(args.limit);
  },
});

export const deleteAccessTokens = mutation({
  args: {
    tokenIds: v.array(v.id("job_access_tokens")),
  },
  handler: async (ctx, args) => {
    for (const tokenId of args.tokenIds) {
      await ctx.db.delete(tokenId);
    }
  },
});

export const purgeExpiredAssets = action({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const expiredJobs = await ctx.runQuery(anyApi.processing.listExpiredJobs, {
      before: now,
      limit: 200,
    });
    const expiredJobRows = expiredJobs as Array<{
      _id: Id<"processing_jobs">;
      sourceUploadKey: string;
      outputKey?: string;
    }>;

    if (expiredJobRows.length > 0) {
      const keys = expiredJobRows.flatMap((job) =>
        [job.sourceUploadKey, job.outputKey].filter(
          (value): value is string => Boolean(value)
        )
      );
      await deleteR2Objects(keys);
      await ctx.runMutation(anyApi.processing.markExpiredAndRelease, {
        jobIds: expiredJobRows.map((job) => job._id),
      });
      logInfo("retention_job_purge", {
        requestId: makeRequestId("ret"),
        count: expiredJobRows.length,
      });
    }

    const expiredTokens = await ctx.runQuery(
      anyApi.processing.listExpiredAccessTokens,
      {
        before: now,
        limit: 500,
      }
    );
    const expiredTokenRows = expiredTokens as Array<{ _id: Id<"job_access_tokens"> }>;
    if (expiredTokenRows.length > 0) {
      await ctx.runMutation(anyApi.processing.deleteAccessTokens, {
        tokenIds: expiredTokenRows.map((token) => token._id),
      });
    }

    return {
      purgedJobs: expiredJobRows.length,
      purgedAccessTokens: expiredTokenRows.length,
    };
  },
});
