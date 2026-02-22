import DodoPayments from "dodopayments";
import { Webhook } from "standardwebhooks";
import { createHash } from "node:crypto";
import { anyApi, actionGeneric, mutationGeneric, queryGeneric } from "convex/server";
import { v, type GenericId as Id } from "convex/values";
import type { Plan, SubscriptionStatus } from "../lib/domain-types";
import { monthKeyFromTimestamp } from "../lib/plans";
import { authComponent } from "./auth";
import { logError, logInfo, makeRequestId } from "./logging";

const action = actionGeneric;
const mutation = mutationGeneric;
const query = queryGeneric;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not configured`);
  return value;
}

function dodoClient(): DodoPayments {
  return new DodoPayments({
    bearerToken: requireEnv("DODO_PAYMENTS_API_KEY"),
    environment:
      process.env.DODO_PAYMENTS_ENVIRONMENT === "live_mode"
        ? "live_mode"
        : "test_mode",
  });
}

function planFromInput(input?: string): Plan {
  if (input === "pro" || input === "enterprise") return input;
  return "pro";
}

export const upsertSubscriptionPointers = mutation({
  args: {
    userId: v.id("users"),
    plan: v.optional(
      v.union(v.literal("free"), v.literal("pro"), v.literal("enterprise"))
    ),
    subscriptionStatus: v.optional(
      v.union(
        v.literal("active"),
        v.literal("cancelled"),
        v.literal("expired"),
        v.literal("on_hold")
      )
    ),
    subscriptionId: v.optional(v.string()),
    customerId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) return;

    await ctx.db.patch(user._id, {
      plan: args.plan ?? user.plan,
      subscriptionStatus: args.subscriptionStatus ?? user.subscriptionStatus,
      subscriptionId: args.subscriptionId ?? user.subscriptionId,
      customerId: args.customerId ?? user.customerId,
      updatedAt: Date.now(),
    });
  },
});

export const createCheckoutSession = action({
  args: {
    plan: v.union(v.literal("pro"), v.literal("enterprise")),
  },
  handler: async (ctx, args) => {
    await authComponent.getAuthUser(ctx);
    const userId = await ctx.runMutation(anyApi.auth.ensureCurrentUser, {});
    const profile = await ctx.runQuery(anyApi.auth.currentUser, {});
    if (!profile) {
      throw new Error("User profile unavailable");
    }

    if (args.plan === "enterprise") {
      throw new Error("Enterprise is sales-assisted only. Please use the contact form.");
    }

    const productId = requireEnv("DODO_PRODUCT_PRO");
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    const response = await dodoClient().subscriptions.create({
      billing: {
        city: "",
        country: "US",
        state: "",
        street: "",
        zipcode: "00000",
      },
      customer: {
        email: profile.email,
        name: profile.name,
      },
      product_id: productId,
      quantity: 1,
      return_url: `${appUrl}/checkout/success`,
      metadata: {
        user_id: String(userId),
        plan: "pro",
      },
    });

    if (response.subscription_id || response.customer?.customer_id) {
      await ctx.runMutation(anyApi.billing.upsertSubscriptionPointers, {
        userId,
        subscriptionId: response.subscription_id ?? undefined,
        customerId: response.customer?.customer_id ?? undefined,
      });
    }

    logInfo("billing_checkout_created", {
      requestId: makeRequestId("chk"),
      userId,
      plan: args.plan,
      subscriptionId: response.subscription_id ?? null,
    });

    return {
      paymentLink: response.payment_link,
      subscriptionId: response.subscription_id,
      customerId: response.customer?.customer_id,
    };
  },
});

export const createPortalSession = action({
  args: {},
  handler: async (ctx) => {
    await authComponent.getAuthUser(ctx);
    const profile = await ctx.runQuery(anyApi.auth.currentUser, {});
    if (!profile?.id) {
      throw new Error("No account profile found");
    }
    if (!profile.customerId) {
      throw new Error("No active billing profile found.");
    }
    if (profile.plan === "free") {
      throw new Error("Customer portal is available for paid plans only.");
    }

    const session = await dodoClient().customers.customerPortal.create(
      profile.customerId,
      { send_email: false }
    );
    return { url: session.link };
  },
});

export const findUserForBillingEvent = query({
  args: {
    subscriptionId: v.optional(v.string()),
    customerId: v.optional(v.string()),
    userId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    if (args.subscriptionId) {
      const bySubscription = await ctx.db
        .query("users")
        // @ts-expect-error Generic builder does not infer index range helpers.
        .withIndex("bySubscriptionId", (q) =>
          q.eq("subscriptionId", args.subscriptionId)
        )
        .unique();
      if (bySubscription) return bySubscription._id;
    }

    if (args.customerId) {
      const byCustomer = await ctx.db
        .query("users")
        // @ts-expect-error Generic builder does not infer index range helpers.
        .withIndex("byCustomerId", (q) => q.eq("customerId", args.customerId))
        .unique();
      if (byCustomer) return byCustomer._id;
    }

    if (args.userId) {
      const direct = await ctx.db.get(args.userId as Id<"users">);
      if (direct) return direct._id;
    }

    return null;
  },
});

export const beginBillingEvent = mutation({
  args: {
    providerEventId: v.string(),
    payloadHash: v.string(),
    payload: v.string(),
    signatureValid: v.boolean(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("billing_events")
      // @ts-expect-error Generic builder does not infer index range helpers.
      .withIndex("byProviderEventId", (q) =>
        q.eq("providerEventId", args.providerEventId)
      )
      .unique();

    if (existing?.processed) {
      return { eventId: existing._id, shouldProcess: false };
    }

    const now = Date.now();
    if (existing) {
      await ctx.db.patch(existing._id, {
        payloadHash: args.payloadHash,
        payload: args.payload,
        signatureValid: args.signatureValid,
        processingStatus: "processing",
        updatedAt: now,
      });
      return { eventId: existing._id, shouldProcess: true };
    }

    const eventId = await ctx.db.insert("billing_events", {
      provider: "dodo",
      providerEventId: args.providerEventId,
      payloadHash: args.payloadHash,
      signatureValid: args.signatureValid,
      processed: false,
      processingStatus: "processing",
      payload: args.payload,
      createdAt: now,
      updatedAt: now,
    });
    return { eventId, shouldProcess: true };
  },
});

export const completeBillingEvent = mutation({
  args: {
    eventId: v.id("billing_events"),
    status: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.eventId, {
      processed: true,
      processingStatus: args.status,
      updatedAt: Date.now(),
    });
  },
});

export const setMonthlyUsageForRenewal = mutation({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const monthKey = monthKeyFromTimestamp(Date.now());
    const doc = await ctx.db
      .query("monthly_usage")
      // @ts-expect-error Generic builder does not infer index range helpers.
      .withIndex("byUserMonth", (q) =>
        q.eq("userId", args.userId).eq("monthKey", monthKey)
      )
      .unique();

    if (!doc) return;
    await ctx.db.patch(doc._id, {
      used: 0,
      updatedAt: Date.now(),
    });
  },
});

export const applySubscriptionUpdate = mutation({
  args: {
    userId: v.id("users"),
    eventType: v.string(),
    plan: v.optional(
      v.union(v.literal("free"), v.literal("pro"), v.literal("enterprise"))
    ),
    subscriptionId: v.optional(v.string()),
    customerId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) return;

    const currentPlan = user.plan as Plan;
    let plan = args.plan ?? currentPlan;
    let subscriptionStatus: SubscriptionStatus =
      user.subscriptionStatus ?? "active";

    switch (args.eventType) {
      case "subscription.active":
      case "subscription.plan_changed":
        subscriptionStatus = "active";
        break;
      case "subscription.renewed":
        subscriptionStatus = "active";
        break;
      case "subscription.cancelled":
        plan = "free";
        subscriptionStatus = "cancelled";
        break;
      case "subscription.expired":
        plan = "free";
        subscriptionStatus = "expired";
        break;
      case "subscription.failed":
      case "subscription.on_hold":
        subscriptionStatus = "on_hold";
        break;
      default:
        return;
    }

    await ctx.db.patch(user._id, {
      plan,
      subscriptionStatus,
      subscriptionId: args.subscriptionId ?? user.subscriptionId,
      customerId: args.customerId ?? user.customerId,
      updatedAt: Date.now(),
    });
  },
});

export const processDodoWebhook = action({
  args: {
    rawBody: v.string(),
    webhookId: v.string(),
    webhookSignature: v.string(),
    webhookTimestamp: v.string(),
  },
  handler: async (ctx, args) => {
    const webhookKey = requireEnv("DODO_PAYMENTS_WEBHOOK_KEY");
    const webhook = new Webhook(webhookKey);
    await webhook.verify(args.rawBody, {
      "webhook-id": args.webhookId,
      "webhook-signature": args.webhookSignature,
      "webhook-timestamp": args.webhookTimestamp,
    });

    const payload = JSON.parse(args.rawBody);
    const eventType = String(payload.type ?? "");
    const data = payload.data ?? {};
    const providerEventId = String(payload.id ?? args.webhookId);
    const payloadHash = createHash("sha256").update(args.rawBody).digest("hex");

    const begin = await ctx.runMutation(anyApi.billing.beginBillingEvent, {
      providerEventId,
      payloadHash,
      payload: args.rawBody,
      signatureValid: true,
    });
    if (!begin.shouldProcess) {
      return { ok: true, duplicate: true };
    }

    const userId = await ctx.runQuery(anyApi.billing.findUserForBillingEvent, {
      subscriptionId: data.subscription_id,
      customerId: data.customer_id,
      userId: data?.metadata?.user_id,
    });

    if (userId) {
      const plan = planFromInput(data?.metadata?.plan);
      await ctx.runMutation(anyApi.billing.applySubscriptionUpdate, {
        userId,
        eventType,
        plan,
        subscriptionId: data.subscription_id,
        customerId: data.customer_id,
      });

      if (eventType === "subscription.renewed") {
        await ctx.runMutation(anyApi.billing.setMonthlyUsageForRenewal, {
          userId,
        });
      }
    } else {
      logError("billing_user_not_found", {
        requestId: makeRequestId("wh"),
        providerEventId,
        eventType,
        subscriptionId: data.subscription_id ?? null,
        customerId: data.customer_id ?? null,
      });
    }

    await ctx.runMutation(anyApi.billing.completeBillingEvent, {
      eventId: begin.eventId,
      status: "processed",
    });

    logInfo("billing_webhook_processed", {
      requestId: makeRequestId("wh"),
      providerEventId,
      eventType,
      userId: userId ?? null,
    });
    return { ok: true, duplicate: false };
  },
});
