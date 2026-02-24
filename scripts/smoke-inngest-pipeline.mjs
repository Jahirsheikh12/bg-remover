#!/usr/bin/env node

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
const secret = process.env.OPS_CHECK_SECRET;

if (!secret) {
  console.error("OPS_CHECK_SECRET is required");
  process.exit(1);
}

const headers = {
  "content-type": "application/json",
  "x-ops-check-secret": secret,
};

async function startSmokeRun() {
  const response = await fetch(`${appUrl.replace(/\/$/, "")}/api/ops/smoke/inngest`, {
    method: "POST",
    headers,
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || !payload.checkId) {
    throw new Error(
      `Failed to start smoke run (${response.status}): ${JSON.stringify(payload)}`
    );
  }
  return payload.checkId;
}

async function getSmokeRun(checkId) {
  const url = `${appUrl.replace(/\/$/, "")}/api/ops/smoke/inngest?checkId=${encodeURIComponent(checkId)}`;
  const response = await fetch(url, {
    method: "GET",
    headers: { "x-ops-check-secret": secret },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`Failed to fetch smoke run (${response.status}): ${JSON.stringify(payload)}`);
  }
  return payload.run;
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  console.log(`Starting Inngest smoke check via ${appUrl} ...`);
  const checkId = await startSmokeRun();
  console.log(`Smoke check started: ${checkId}`);

  const maxAttempts = 40;
  for (let i = 0; i < maxAttempts; i += 1) {
    const run = await getSmokeRun(checkId);
    console.log(`Attempt ${i + 1}/${maxAttempts}: status=${run.status}`);

    if (run.status === "passed") {
      console.log("Smoke check passed.");
      process.exit(0);
    }
    if (run.status === "failed") {
      throw new Error(`Smoke check failed: ${run.error || "unknown error"}`);
    }

    await wait(3000);
  }

  throw new Error("Smoke check timed out waiting for completion");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
