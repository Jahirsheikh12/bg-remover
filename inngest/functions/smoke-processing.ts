import { makeFunctionReference } from "convex/server";
import { createConvexAdminClient, requireServerEnv } from "@/lib/server/convex-admin";
import { inngest } from "../client";

type ProcessingWiringSmokeEvent = {
  checkId: string;
  requestId: string;
};

const markSystemCheckRunningRef = makeFunctionReference<
  "mutation",
  { checkId: string; requestId: string },
  void
>("processing:markSystemCheckRunning");

const markSystemCheckPassedRef = makeFunctionReference<
  "mutation",
  { checkId: string; requestId: string; details?: string },
  void
>("processing:markSystemCheckPassed");

const markSystemCheckFailedRef = makeFunctionReference<
  "mutation",
  { checkId: string; requestId: string; error: string },
  void
>("processing:markSystemCheckFailed");

const processingHealthRef = makeFunctionReference<
  "query",
  Record<string, never>,
  { ok: boolean }
>(
  "processing:health"
);

function workerHealthUrl(): string {
  return `${requireServerEnv("PROCESSOR_WORKER_URL").replace(/\/$/, "")}/health`;
}

function failureEventPayload(
  payload: unknown
): { checkId?: string; requestId?: string } | null {
  if (
    !payload ||
    typeof payload !== "object" ||
    !("data" in payload) ||
    typeof payload.data !== "object" ||
    !payload.data ||
    !("event" in payload.data) ||
    typeof payload.data.event !== "object" ||
    !payload.data.event
  ) {
    return null;
  }

  const innerEvent = payload.data.event as { data?: unknown };
  if (!innerEvent.data || typeof innerEvent.data !== "object") {
    return null;
  }

  const data = innerEvent.data as { checkId?: unknown; requestId?: unknown };
  return {
    checkId: typeof data.checkId === "string" ? data.checkId : undefined,
    requestId: typeof data.requestId === "string" ? data.requestId : undefined,
  };
}

export const smokeProcessingWiring = inngest.createFunction(
  {
    id: "processing-wiring-smoke",
    retries: 2,
    onFailure: async ({ event, error, step }) => {
      const payload = failureEventPayload(event);
      if (!payload?.checkId || !payload?.requestId) {
        return { updated: false, reason: "missing_check_payload" };
      }

      const client = createConvexAdminClient();
      await step.run("mark-smoke-failed", async () => {
        await client.mutation(markSystemCheckFailedRef, {
          checkId: payload.checkId as string,
          requestId: payload.requestId as string,
          error:
            error instanceof Error
              ? error.message
              : "Smoke check failed after retry exhaustion",
        });
      });

      return { updated: true, checkId: payload.checkId };
    },
  },
  { event: "processing/wiring.smoke" },
  async ({ event, step }) => {
    const data = event.data as ProcessingWiringSmokeEvent;
    if (!data?.checkId || !data?.requestId) {
      throw new Error("Missing checkId/requestId in processing/wiring.smoke event");
    }

    const client = createConvexAdminClient();

    await step.run("mark-smoke-running", async () => {
      await client.mutation(markSystemCheckRunningRef, {
        checkId: data.checkId,
        requestId: data.requestId,
      });
    });

    const convexHealth = await step.run("check-convex-processing-health", async () => {
      return await client.query(processingHealthRef, {});
    });
    if (!convexHealth?.ok) {
      throw new Error("Convex processing health check did not return ok=true");
    }

    const workerHealth = await step.run("check-worker-health-endpoint", async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8_000);
      try {
        const response = await fetch(workerHealthUrl(), {
          method: "GET",
          signal: controller.signal,
        });
        const body = await response.text();
        if (!response.ok) {
          throw new Error(`Worker health failed (${response.status}): ${body}`);
        }
        return body;
      } finally {
        clearTimeout(timeout);
      }
    });

    await step.run("mark-smoke-passed", async () => {
      await client.mutation(markSystemCheckPassedRef, {
        checkId: data.checkId,
        requestId: data.requestId,
        details: JSON.stringify({
          convexHealthOk: Boolean(convexHealth.ok),
          workerHealth: workerHealth.slice(0, 400),
          checkedAt: Date.now(),
        }),
      });
    });

    return {
      checkId: data.checkId,
      status: "passed",
    };
  }
);
