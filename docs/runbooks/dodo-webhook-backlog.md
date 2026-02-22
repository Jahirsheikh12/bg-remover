# Runbook: Dodo Webhook Backlog

## Symptoms

- Payments completed but plans not updated.
- Repeated retries from Dodo.
- Growing unprocessed `billing_events`.

## Checks

1. Verify Convex `/webhooks/dodo` endpoint availability.
2. Validate `DODO_PAYMENTS_WEBHOOK_KEY`.
3. Inspect webhook signature failures and idempotency collisions.

## Mitigation

1. Restore webhook signature verification path first.
2. Replay missing events from Dodo dashboard.
3. Confirm each replay updates one `billing_events` row exactly once.

