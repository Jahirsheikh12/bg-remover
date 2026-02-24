import { makeFunctionReference } from "convex/server";
import { createConvexAdminClient } from "@/lib/server/convex-admin";
import { inngest } from "../client";

type ProcessingJobCreatedEvent = {
  jobId: string;
  requestId: string;
};

const dispatchJobToWorkerRef = makeFunctionReference<
  "action",
  { jobId: string },
  { status: string; skipped: boolean; workerJobId?: string | null }
>("processing:dispatchJobToWorker");

const failAndReleaseReservationRef = makeFunctionReference<
  "mutation",
  { jobId: string; error: string },
  void
>("processing:failAndReleaseReservation");

function failureEventPayload(
  payload: unknown
): { jobId?: string; requestId?: string } | null {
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

  const data = innerEvent.data as { jobId?: unknown; requestId?: unknown };
  return {
    jobId: typeof data.jobId === "string" ? data.jobId : undefined,
    requestId: typeof data.requestId === "string" ? data.requestId : undefined,
  };
}

export const dispatchProcessingJob = inngest.createFunction(
  {
    id: "dispatch-processing-job",
    retries: 3,
    onFailure: async ({ event, error, step }) => {
      const payload = failureEventPayload(event);
      if (!payload?.jobId) {
        return { released: false, reason: "missing_job_id" };
      }

      const client = createConvexAdminClient();
      await step.run("release-quota-after-retry-exhaustion", async () => {
        await client.mutation(failAndReleaseReservationRef, {
          jobId: payload.jobId as string,
          error:
            error instanceof Error
              ? error.message
              : "Dispatch failed after retry exhaustion",
        });
      });

      return {
        released: true,
        jobId: payload.jobId,
        requestId: payload.requestId ?? null,
      };
    },
  },
  { event: "processing/job.created" },
  async ({ event, step }) => {
    const data = event.data as ProcessingJobCreatedEvent;
    if (!data?.jobId) {
      throw new Error("Missing jobId in processing/job.created event");
    }

    const client = createConvexAdminClient();

    return await step.run("dispatch-to-python-worker", async () => {
      return await client.action(dispatchJobToWorkerRef, {
        jobId: data.jobId,
      });
    });
  }
);
