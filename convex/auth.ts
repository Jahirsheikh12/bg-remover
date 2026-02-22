import { createClient as createAuthClient } from "@convex-dev/better-auth";
import type { GenericCtx } from "@convex-dev/better-auth";
import { convex } from "@convex-dev/better-auth/plugins";
import { betterAuth } from "better-auth";
import {
  componentsGeneric,
  mutationGeneric,
  queryGeneric,
  type GenericDataModel,
} from "convex/server";
import { v } from "convex/values";
import type { Plan, SubscriptionStatus } from "../lib/domain-types";
import { PLAN_LIMITS, monthKeyFromTimestamp } from "../lib/plans";
import authConfig from "./auth.config";
import schema from "./schema";

const components = componentsGeneric();
const query = queryGeneric;
const mutation = mutationGeneric;

export const authComponent = createAuthClient(components.betterAuth, {
  local: { schema },
});

export const createAuth = (ctx: GenericCtx<GenericDataModel>) =>
  betterAuth({
    database: authComponent.adapter(ctx),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
      minPasswordLength: 8,
    },
    session: {
      expiresIn: 60 * 60 * 24 * 30,
    },
    plugins: [convex({ authConfig })],
  });

export const { getAuthUser } = authComponent.clientApi();

function coerceDate(value: unknown, fallback: number): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? fallback : parsed;
  }
  if (value instanceof Date) return value.getTime();
  return fallback;
}

interface AuthUserLike {
  id?: string;
  email?: string | null;
  name?: string | null;
  createdAt?: unknown;
}

function buildDefaultProfile(authUser: AuthUserLike) {
  const now = Date.now();
  const createdAt = coerceDate(authUser?.createdAt, now);
  const plan: Plan = "free";
  const subscriptionStatus: SubscriptionStatus = "active";

  return {
    authUserId: String(authUser?.id ?? ""),
    email: String(authUser?.email ?? ""),
    name: String(authUser?.name ?? "User"),
    plan,
    subscriptionStatus,
    subscriptionId: undefined,
    customerId: undefined,
    imagesProcessed: 0,
    createdAt,
    updatedAt: now,
  };
}

export const ensureCurrentUser = mutation({
  args: {},
  handler: async (ctx) => {
    const authUser = await authComponent.safeGetAuthUser(ctx);
    if (!authUser) {
      throw new Error("Not authenticated");
    }

    const existing = await ctx.db
      .query("users")
      .withIndex("byAuthUserId", (q) => q.eq("authUserId", authUser.id))
      .unique();

    const now = Date.now();
    if (existing) {
      await ctx.db.patch(existing._id, {
        email: authUser.email ?? existing.email,
        name: authUser.name ?? existing.name,
        updatedAt: now,
      });
      return existing._id;
    }

    const profile = buildDefaultProfile(authUser);
    return await ctx.db.insert("users", profile);
  },
});

export const currentUser = query({
  args: {},
  handler: async (ctx) => {
    const authUser = await authComponent.safeGetAuthUser(ctx);
    if (!authUser) return null;

    const profile = await ctx.db
      .query("users")
      // @ts-expect-error Generic builder does not infer index range helpers.
      .withIndex("byAuthUserId", (q) => q.eq("authUserId", authUser.id))
      .unique();

    if (!profile) {
      const fallback = buildDefaultProfile(authUser);
      const limit = PLAN_LIMITS[fallback.plan].imagesPerMonth;
      return {
        id: null,
        ...fallback,
        usage: {
          used: 0,
          limit,
          remaining: limit,
        },
      };
    }

    const monthKey = monthKeyFromTimestamp(Date.now());
    const usage = await ctx.db
      .query("monthly_usage")
      // @ts-expect-error Generic builder does not infer index range helpers.
      .withIndex("byUserMonth", (q) =>
        q.eq("userId", profile._id).eq("monthKey", monthKey)
      )
      .unique();

    const limit = PLAN_LIMITS[profile.plan as Plan].imagesPerMonth;
    const used = usage?.used ?? 0;

    return {
      id: profile._id,
      authUserId: profile.authUserId,
      email: profile.email,
      name: profile.name,
      plan: profile.plan as Plan,
      subscriptionStatus: profile.subscriptionStatus as SubscriptionStatus,
      subscriptionId: profile.subscriptionId,
      customerId: profile.customerId,
      imagesProcessed: profile.imagesProcessed,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt,
      usage: {
        used,
        limit,
        remaining: Math.max(limit - used, 0),
      },
    };
  },
});

export const usage = query({
  args: {},
  handler: async (ctx) => {
    const authUser = await authComponent.safeGetAuthUser(ctx);
    if (!authUser) {
      throw new Error("Not authenticated");
    }

    const profile = await ctx.db
      .query("users")
      // @ts-expect-error Generic builder does not infer index range helpers.
      .withIndex("byAuthUserId", (q) => q.eq("authUserId", authUser.id))
      .unique();

    const plan: Plan = (profile?.plan as Plan) ?? "free";
    const limit = PLAN_LIMITS[plan].imagesPerMonth;

    if (!profile) {
      return {
        used: 0,
        limit,
        remaining: limit,
      };
    }

    const monthKey = monthKeyFromTimestamp(Date.now());
    const usageRow = await ctx.db
      .query("monthly_usage")
      // @ts-expect-error Generic builder does not infer index range helpers.
      .withIndex("byUserMonth", (q) =>
        q.eq("userId", profile._id).eq("monthKey", monthKey)
      )
      .unique();

    const used = usageRow?.used ?? 0;
    return {
      used,
      limit,
      remaining: Math.max(limit - used, 0),
    };
  },
});

export const adminSetPlan = mutation({
  args: {
    userId: v.id("users"),
    plan: v.union(v.literal("free"), v.literal("pro"), v.literal("enterprise")),
    subscriptionStatus: v.union(
      v.literal("active"),
      v.literal("cancelled"),
      v.literal("expired"),
      v.literal("on_hold")
    ),
    subscriptionId: v.optional(v.string()),
    customerId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.userId, {
      plan: args.plan,
      subscriptionStatus: args.subscriptionStatus,
      subscriptionId: args.subscriptionId,
      customerId: args.customerId,
      updatedAt: Date.now(),
    });
  },
});
