# ClearCut (Web-Only Background Remover)

ClearCut is a web-first background removal application built with Next.js + Convex.
This release intentionally removes API productization and focuses on authenticated web workflows.

## Stack

- Frontend: Next.js 16 (App Router) on Vercel
- Backend: Convex (auth, jobs, billing state, contact leads, webhooks)
- Auth: Better Auth + Convex component (email/password)
- Worker orchestration: Inngest function workers
- Processing engine: Python FastAPI service (`rembg + U2Net`) on Render
- Binary storage: Cloudflare R2
- Billing: Dodo Payments (Pro self-serve, Enterprise via contact form)

## Core Flows

1. User signs in via `/login`.
2. Client requests signed upload URL from `processing.getUploadUrl`.
3. Client uploads original image to R2.
4. Client creates job via `processing.createJob` (quota reservation enforced + Inngest event enqueue).
5. Inngest worker dispatches the queued job to the Python processor.
6. Python processor reports result to Convex `/worker/job-result` with HMAC signature.
7. Client polls `processing.getJob` and fetches signed result via `processing.getDownloadUrl`.
8. Retention cron purges binaries after 1 hour.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Copy env template:
```bash
cp .env.example .env.local
```

3. Configure Convex deployment:
```bash
npx convex dev
```

4. Run web app:
```bash
npm run dev
```

5. Run Inngest dev server (separate shell):
```bash
npx inngest-cli@latest dev -u http://localhost:3000/api/inngest
```

6. Run worker locally (separate shell):
```bash
cd services/processor
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 10000
```

## Ops Checks

- Health endpoint: `GET /api/ops/health`
  - Returns `200` when Convex, worker health, and required env wiring are all valid.
  - Returns `503` when a dependency check fails.

- Inngest smoke run endpoint (protected):
  - `POST /api/ops/smoke/inngest` with header `x-ops-check-secret: $OPS_CHECK_SECRET`
  - `GET /api/ops/smoke/inngest?checkId=<id>` with same header
  - This validates event ingestion -> Inngest function execution -> Convex call -> worker health call.

- CLI smoke runner:
```bash
npm run smoke:inngest
```
Requires `NEXT_PUBLIC_APP_URL` and `OPS_CHECK_SECRET`.

## CI

GitHub Actions workflow at `.github/workflows/ci.yml` runs:

- web lint with `--max-warnings=0`
- web build
- worker unit tests
- Playwright tests when `tests/e2e/**/*.spec.ts` exists
