import { Resend } from "resend";
import { actionGeneric, anyApi, mutationGeneric } from "convex/server";
import { v } from "convex/values";
import { logError, logInfo, makeRequestId } from "./logging";
import { enforceRateLimit } from "./rate-limit";

const action = actionGeneric;
const mutation = mutationGeneric;

export const touchContactRateLimit = mutation({
  args: {
    email: v.string(),
  },
  handler: async (ctx, args) => {
    await enforceRateLimit(
      ctx,
      `contact:${args.email.toLowerCase().trim()}`,
      3,
      10 * 60
    );
  },
});

export const insertLead = mutation({
  args: {
    name: v.string(),
    email: v.string(),
    company: v.optional(v.string()),
    message: v.string(),
    useCase: v.optional(v.string()),
    requestId: v.string(),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    return await ctx.db.insert("contact_leads", {
      ...args,
      status: "new",
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const submitLead = action({
  args: {
    name: v.string(),
    email: v.string(),
    company: v.optional(v.string()),
    message: v.string(),
    useCase: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const requestId = makeRequestId("lead");
    await ctx.runMutation(anyApi.contact.touchContactRateLimit, {
      email: args.email,
    });

    const leadId = await ctx.runMutation(anyApi.contact.insertLead, {
      ...args,
      requestId,
    });

    const apiKey = process.env.RESEND_API_KEY;
    const notifyTo = process.env.CONTACT_NOTIFICATION_EMAIL;
    const from = process.env.RESEND_FROM_EMAIL ?? "ClearCut <noreply@clearcut.app>";

    if (apiKey && notifyTo) {
      try {
        const resend = new Resend(apiKey);
        await resend.emails.send({
          from,
          to: notifyTo,
          subject: `[ClearCut Enterprise Lead] ${args.name} (${args.email})`,
          text: [
            `Request ID: ${requestId}`,
            `Lead ID: ${leadId}`,
            `Name: ${args.name}`,
            `Email: ${args.email}`,
            `Company: ${args.company ?? "N/A"}`,
            `Use Case: ${args.useCase ?? "N/A"}`,
            "",
            "Message:",
            args.message,
          ].join("\n"),
        });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Resend notification failed";
        logError("contact_notification_failed", {
          requestId,
          leadId,
          error: message,
        });
      }
    }

    logInfo("contact_lead_submitted", {
      requestId,
      leadId,
      email: args.email,
    });

    return { leadId, requestId };
  },
});
