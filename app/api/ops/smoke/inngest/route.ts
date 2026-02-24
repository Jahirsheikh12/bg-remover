import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { makeFunctionReference } from "convex/server";
import { createConvexAdminClient, requireServerEnv } from "@/lib/server/convex-admin";

export const runtime = "nodejs";

const createSystemCheckRef = makeFunctionReference<
  "mutation",
  { checkId: string; requestId: string },
  { checkId: string }
>("processing:createSystemCheck");

const setSystemCheckEventIdRef = makeFunctionReference<
  "mutation",
  { checkId: string; eventId: string },
  void
>("processing:setSystemCheckEventId");

const markSystemCheckFailedRef = makeFunctionReference<
  "mutation",
  { checkId: string; requestId: string; error: string },
  void
>("processing:markSystemCheckFailed");

const getSystemCheckRef = makeFunctionReference<
  "query",
  { checkId: string },
  {
    checkId: string;
    status: string;
    requestId: string;
    eventId?: string;
    details?: string;
    error?: string;
    createdAt: number;
    updatedAt: number;
    finishedAt?: number;
  } | null
>("processing:getSystemCheck");

function eventIngestUrl(eventKey: string): string {
  const base = (process.env.INNGEST_EVENT_URL ?? "https://inn.gs/e").replace(/\/$/, "");
  return `${base}/${eventKey}`;
}

function requestIdFromCheckId(checkId: string): string {
  const digest = createHash("sha1").update(checkId).digest("hex").slice(0, 12);
  return `smk_${digest}`;
}

function isAuthorized(request: NextRequest): boolean {
  const expected = process.env.OPS_CHECK_SECRET;
  if (!expected) {
    return false;
  }
  const given = request.headers.get("x-ops-check-secret");
  if (!given) {
    return false;
  }
  const a = Buffer.from(expected);
  const b = Buffer.from(given);
  if (a.length !== b.length) {
    return false;
  }
  return timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const eventKey = requireServerEnv("INNGEST_EVENT_KEY");
    const client = createConvexAdminClient();
    const checkId = randomUUID();
    const requestId = requestIdFromCheckId(checkId);

    await client.mutation(createSystemCheckRef, {
      checkId,
      requestId,
    });

    try {
      const response = await fetch(eventIngestUrl(eventKey), {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          name: "processing/wiring.smoke",
          data: {
            checkId,
            requestId,
          },
        }),
      });

      if (!response.ok) {
        const body = await response.text();
        throw new Error(`Inngest event enqueue failed (${response.status}): ${body}`);
      }

      const payload = (await response.json().catch(() => ({}))) as {
        ids?: string[];
      };
      const eventId = payload.ids?.[0];
      if (eventId) {
        await client.mutation(setSystemCheckEventIdRef, {
          checkId,
          eventId,
        });
      }

      return NextResponse.json({
        ok: true,
        checkId,
        requestId,
        eventId: eventId ?? null,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to enqueue smoke run";
      await client.mutation(markSystemCheckFailedRef, {
        checkId,
        requestId,
        error: message,
      });
      return NextResponse.json(
        { ok: false, checkId, requestId, error: message },
        { status: 500 }
      );
    }
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Failed to start smoke check",
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const checkId = request.nextUrl.searchParams.get("checkId");
  if (!checkId) {
    return NextResponse.json({ error: "checkId is required" }, { status: 400 });
  }

  try {
    const client = createConvexAdminClient();
    const run = await client.query(getSystemCheckRef, { checkId });
    if (!run) {
      return NextResponse.json({ error: "Smoke check not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, run });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: error instanceof Error ? error.message : "Failed to read smoke check",
      },
      { status: 500 }
    );
  }
}
