# Runbook: Cloudflare R2 Outage

## Symptoms

- Upload URL PUT requests fail.
- Worker cannot download source or upload result.
- Spike in failed jobs with storage/network errors.

## Checks

1. Confirm R2 status and incident reports.
2. Validate credentials and bucket config (`R2_*` variables).
3. Test a manual signed URL PUT/GET round-trip.

## Mitigation

1. Temporarily stop job dispatch in Convex (maintenance mode).
2. Keep auth and billing enabled while processing is paused.
3. Resume dispatch only after manual storage validation succeeds.

