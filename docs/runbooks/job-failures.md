# Runbook: Job Stuck or Failed

## Symptoms

- Jobs remain in `queued`/`dispatched`/`processing` for longer than expected.
- Elevated `failed` job status in dashboard or logs.

## Checks

1. Confirm worker health endpoint: `GET /health`.
2. Inspect Convex logs for `job_dispatch_failed` or `worker_result_error`.
3. Verify `PROCESSOR_WORKER_URL`, `PROCESSOR_DISPATCH_SECRET`, and `WORKER_CALLBACK_SECRET`.
4. Check R2 signed URL expiration and worker upload/download response status.

## Mitigation

1. Restart worker service.
2. Requeue affected jobs by creating new jobs from original user uploads.
3. If failures persist, enable maintenance messaging and pause new processing requests.

