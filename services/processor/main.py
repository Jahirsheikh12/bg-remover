import asyncio
import hashlib
import hmac
import json
import logging
import os
import time
from io import BytesIO
from typing import Literal, Optional
from uuid import uuid4

import httpx
from fastapi import BackgroundTasks, FastAPI, Header, HTTPException, Request
from PIL import Image
from pydantic import BaseModel, Field
from rembg import new_session, remove
import sentry_sdk
from sentry_sdk.integrations.fastapi import FastApiIntegration

logger = logging.getLogger("processor")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")

sentry_dsn = os.getenv("SENTRY_DSN")
if sentry_dsn:
    sentry_sdk.init(
        dsn=sentry_dsn,
        integrations=[FastApiIntegration()],
        traces_sample_rate=float(os.getenv("SENTRY_TRACES_SAMPLE_RATE", "0.1")),
    )

app = FastAPI(title="ClearCut Processor", version="1.0.0")
session = None


class SourcePayload(BaseModel):
    key: str
    url: str
    contentType: str
    filename: str


class OutputPayload(BaseModel):
    key: str
    url: str
    contentType: str = "image/png"


class CallbackPayload(BaseModel):
    url: str
    secret: str


class ProcessPayload(BaseModel):
    requestId: str
    jobId: str
    userId: str
    source: SourcePayload
    output: OutputPayload
    callback: CallbackPayload


class WorkerCallbackBody(BaseModel):
    requestId: str
    jobId: str
    status: Literal["processing", "succeeded", "failed"]
    outputKey: Optional[str] = None
    error: Optional[str] = None
    imageWidth: Optional[int] = Field(default=None, ge=1)
    imageHeight: Optional[int] = Field(default=None, ge=1)


def require_env(name: str) -> str:
    value = os.getenv(name)
    if not value:
        raise RuntimeError(f"{name} is required")
    return value


def verify_dispatch_signature(raw_body: bytes, signature: str) -> bool:
    secret = require_env("PROCESSOR_DISPATCH_SECRET")
    expected = hmac.new(secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature)


def callback_signature(secret: str, timestamp: str, raw_body: str) -> str:
    payload = f"{timestamp}.{raw_body}".encode("utf-8")
    return hmac.new(secret.encode("utf-8"), payload, hashlib.sha256).hexdigest()


async def post_worker_callback(callback: CallbackPayload, body: WorkerCallbackBody) -> None:
    serialized = body.model_dump_json(exclude_none=True)
    timestamp = str(int(time.time() * 1000))
    signature = callback_signature(callback.secret, timestamp, serialized)

    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.post(
            callback.url,
            content=serialized,
            headers={
                "content-type": "application/json",
                "x-worker-timestamp": timestamp,
                "x-worker-signature": signature,
            },
        )
        if response.status_code >= 300:
            logger.error("callback_failed status=%s body=%s", response.status_code, response.text)


async def download_source(source: SourcePayload) -> bytes:
    async with httpx.AsyncClient(timeout=120.0) as client:
        response = await client.get(source.url)
        response.raise_for_status()
        return response.content


def run_rembg(image_bytes: bytes) -> bytes:
    global session
    if session is None:
        session = new_session("u2net")
    return remove(image_bytes, session=session)


async def upload_result(output: OutputPayload, image_bytes: bytes) -> None:
    async with httpx.AsyncClient(timeout=120.0) as client:
        response = await client.put(
            output.url,
            content=image_bytes,
            headers={"content-type": output.contentType},
        )
        response.raise_for_status()


async def process_job(payload: ProcessPayload, worker_job_id: str) -> None:
    logger.info(
        "job_started requestId=%s workerJobId=%s jobId=%s userId=%s",
        payload.requestId,
        worker_job_id,
        payload.jobId,
        payload.userId,
    )

    await post_worker_callback(
        payload.callback,
        WorkerCallbackBody(
            requestId=payload.requestId,
            jobId=payload.jobId,
            status="processing",
        ),
    )

    try:
        source_bytes = await download_source(payload.source)
        result_bytes = await asyncio.to_thread(run_rembg, source_bytes)
        await upload_result(payload.output, result_bytes)

        width: Optional[int] = None
        height: Optional[int] = None
        try:
            image = Image.open(BytesIO(result_bytes))
            width, height = image.size
        except Exception:
            logger.warning("image_dimensions_unavailable jobId=%s", payload.jobId)

        await post_worker_callback(
            payload.callback,
            WorkerCallbackBody(
                requestId=payload.requestId,
                jobId=payload.jobId,
                status="succeeded",
                outputKey=payload.output.key,
                imageWidth=width,
                imageHeight=height,
            ),
        )
        logger.info(
            "job_succeeded requestId=%s workerJobId=%s jobId=%s",
            payload.requestId,
            worker_job_id,
            payload.jobId,
        )
    except Exception as exc:
        message = str(exc)
        logger.exception(
            "job_failed requestId=%s workerJobId=%s jobId=%s error=%s",
            payload.requestId,
            worker_job_id,
            payload.jobId,
            message,
        )
        await post_worker_callback(
            payload.callback,
            WorkerCallbackBody(
                requestId=payload.requestId,
                jobId=payload.jobId,
                status="failed",
                error=message,
            ),
        )


@app.get("/health")
async def health():
    return {"ok": True}


@app.post("/process")
async def process(
    request: Request,
    background_tasks: BackgroundTasks,
    x_processor_signature: Optional[str] = Header(default=None),
):
    if not x_processor_signature:
        raise HTTPException(status_code=401, detail="Missing signature")

    raw_body = await request.body()
    if not verify_dispatch_signature(raw_body, x_processor_signature):
        raise HTTPException(status_code=401, detail="Invalid signature")

    try:
        payload = ProcessPayload.model_validate_json(raw_body)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid payload: {exc}") from exc

    worker_job_id = f"wrk_{uuid4().hex[:18]}"
    background_tasks.add_task(process_job, payload, worker_job_id)

    return {"accepted": True, "workerJobId": worker_job_id}
