import type { MutationCtx } from "./types";

export async function enforceRateLimit(
  ctx: MutationCtx,
  key: string,
  maxRequests: number,
  windowSeconds: number
) {
  const now = Date.now();
  const windowStart = Math.floor(now / (windowSeconds * 1000)) * windowSeconds * 1000;

  const existing = await ctx.db
    .query("rate_limits")
    // @ts-expect-error Generic builder does not infer index range helpers.
    .withIndex("byKeyWindow", (q) => q.eq("key", key).eq("windowStart", windowStart))
    .unique();

  if (!existing) {
    await ctx.db.insert("rate_limits", {
      key,
      windowStart,
      count: 1,
    });
    return;
  }

  const currentCount = typeof existing.count === "number" ? existing.count : 0;

  if (currentCount >= maxRequests) {
    throw new Error("Too many requests. Please try again shortly.");
  }

  await ctx.db.patch(existing._id, {
    count: currentCount + 1,
  });
}
