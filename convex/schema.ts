import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    authUserId: v.string(),
    email: v.string(),
    name: v.string(),
    plan: v.union(v.literal("free"), v.literal("pro"), v.literal("enterprise")),
    subscriptionStatus: v.union(
      v.literal("active"),
      v.literal("cancelled"),
      v.literal("expired"),
      v.literal("on_hold")
    ),
    subscriptionId: v.optional(v.string()),
    customerId: v.optional(v.string()),
    imagesProcessed: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("byAuthUserId", ["authUserId"])
    .index("byEmail", ["email"])
    .index("bySubscriptionId", ["subscriptionId"])
    .index("byCustomerId", ["customerId"]),

  usage_reservations: defineTable({
    userId: v.id("users"),
    monthKey: v.string(),
    status: v.union(
      v.literal("reserved"),
      v.literal("consumed"),
      v.literal("released")
    ),
    jobId: v.optional(v.id("processing_jobs")),
    reason: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("byUserMonth", ["userId", "monthKey"])
    .index("byJobId", ["jobId"]),

  monthly_usage: defineTable({
    userId: v.id("users"),
    monthKey: v.string(),
    used: v.number(),
    limit: v.number(),
    updatedAt: v.number(),
  }).index("byUserMonth", ["userId", "monthKey"]),

  processing_jobs: defineTable({
    userId: v.id("users"),
    status: v.union(
      v.literal("queued"),
      v.literal("dispatched"),
      v.literal("processing"),
      v.literal("succeeded"),
      v.literal("failed"),
      v.literal("expired")
    ),
    reservationId: v.id("usage_reservations"),
    requestId: v.string(),
    workerJobId: v.optional(v.string()),
    sourceUploadKey: v.string(),
    sourceContentType: v.string(),
    originalFilename: v.string(),
    outputKey: v.optional(v.string()),
    error: v.optional(v.string()),
    imageWidth: v.optional(v.number()),
    imageHeight: v.optional(v.number()),
    startedAt: v.optional(v.number()),
    finishedAt: v.optional(v.number()),
    expiresAt: v.number(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("byUserCreatedAt", ["userId", "createdAt"])
    .index("byStatus", ["status"])
    .index("byExpiresAt", ["expiresAt"]),

  billing_events: defineTable({
    provider: v.string(),
    providerEventId: v.string(),
    payloadHash: v.string(),
    signatureValid: v.boolean(),
    processed: v.boolean(),
    processingStatus: v.string(),
    payload: v.string(),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("byProviderEventId", ["providerEventId"])
    .index("byCreatedAt", ["createdAt"]),

  contact_leads: defineTable({
    name: v.string(),
    email: v.string(),
    company: v.optional(v.string()),
    message: v.string(),
    useCase: v.optional(v.string()),
    status: v.union(
      v.literal("new"),
      v.literal("contacted"),
      v.literal("qualified"),
      v.literal("closed")
    ),
    createdAt: v.number(),
    updatedAt: v.number(),
    requestId: v.string(),
  }).index("byCreatedAt", ["createdAt"]),

  job_access_tokens: defineTable({
    userId: v.id("users"),
    jobId: v.optional(v.id("processing_jobs")),
    kind: v.union(v.literal("upload"), v.literal("download"), v.literal("worker")),
    url: v.string(),
    expiresAt: v.number(),
    createdAt: v.number(),
  }).index("byExpiresAt", ["expiresAt"]),

  rate_limits: defineTable({
    key: v.string(),
    windowStart: v.number(),
    count: v.number(),
  }).index("byKeyWindow", ["key", "windowStart"]),

  system_checks: defineTable({
    checkId: v.string(),
    kind: v.union(v.literal("inngest_worker_pipeline")),
    status: v.union(
      v.literal("queued"),
      v.literal("running"),
      v.literal("passed"),
      v.literal("failed")
    ),
    requestId: v.string(),
    eventId: v.optional(v.string()),
    details: v.optional(v.string()),
    error: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
    finishedAt: v.optional(v.number()),
  })
    .index("byCheckId", ["checkId"])
    .index("byCreatedAt", ["createdAt"]),
});
