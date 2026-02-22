# Runbook: Worker Downtime

## Symptoms

- Dispatch calls fail from Convex.
- No worker callbacks received.
- Jobs accumulate in `queued`/`dispatched`.

## Checks

1. Confirm Render service state and deployment logs.
2. Validate worker env vars (`PROCESSOR_DISPATCH_SECRET`, `WORKER_CALLBACK_SECRET`).
3. Verify model initialization and memory pressure events.

## Mitigation

1. Restart or redeploy worker service.
2. Scale instance size if OOM/restarts occur.
3. Keep processing disabled until a successful test job completes end-to-end.

