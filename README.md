# ClearCut (Web-Only Background Remover)

ClearCut is a web-first background removal application built with Next.js + Convex.
This release intentionally removes API productization and focuses on authenticated web workflows.

## Stack

- Frontend: Next.js 16 (App Router) on Vercel
- Backend: Convex (auth, jobs, billing state, contact leads, webhooks)
- Auth: Better Auth + Convex component (email/password)
- Processing: Python FastAPI worker (`rembg + U2Net`) on Render
- Binary storage: Cloudflare R2
- Billing: Dodo Payments (Pro self-serve, Enterprise via contact form)

## Core Flows

1. User signs in via `/login`.
2. Client requests signed upload URL from `processing.getUploadUrl`.
3. Client uploads original image to R2.
4. Client creates job via `processing.createJob` (quota reservation enforced).
5. Worker processes image and reports result to Convex `/worker/job-result` with HMAC signature.
6. Client polls `processing.getJob` and fetches signed result via `processing.getDownloadUrl`.
7. Retention cron purges binaries after 1 hour.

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

5. Run worker locally (separate shell):
```bash
cd services/processor
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 10000
```

## CI

GitHub Actions workflow at `.github/workflows/ci.yml` runs:

- web lint with `--max-warnings=0`
- web build
- worker unit tests
- Playwright tests when `tests/e2e/**/*.spec.ts` exists

