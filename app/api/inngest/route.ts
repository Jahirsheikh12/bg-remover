import { dispatchProcessingJob } from "@/inngest/functions/dispatch-processing";
import { smokeProcessingWiring } from "@/inngest/functions/smoke-processing";
import { inngest } from "@/inngest/client";
import { serve } from "inngest/next";

export const runtime = "nodejs";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [dispatchProcessingJob, smokeProcessingWiring],
});
