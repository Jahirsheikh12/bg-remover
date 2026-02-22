# ClearCut Processor Worker

FastAPI worker for server-side background removal using `rembg + U2Net`.

## Endpoints

- `GET /health` - readiness probe
- `POST /process` - authenticated dispatch endpoint

## Environment Variables

- `PROCESSOR_DISPATCH_SECRET` - verifies dispatch signatures from Convex
- `WORKER_CALLBACK_SECRET` - used by Convex callback verification

## Local Run

```bash
cd services/processor
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 10000
```

## Render Notes

- Deploy from `services/processor`
- Add health check path: `/health`
- Set `PROCESSOR_DISPATCH_SECRET` and `WORKER_CALLBACK_SECRET`
- Recommended instance type: at least 1 vCPU / 2 GB RAM for stable `u2net` inference

