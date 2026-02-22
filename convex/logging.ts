interface LogFields {
  [key: string]: unknown;
}

export function logInfo(message: string, fields: LogFields = {}) {
  console.log(
    JSON.stringify({
      level: "info",
      message,
      ts: new Date().toISOString(),
      ...fields,
    })
  );
}

export function logError(message: string, fields: LogFields = {}) {
  console.error(
    JSON.stringify({
      level: "error",
      message,
      ts: new Date().toISOString(),
      ...fields,
    })
  );
}

export function makeRequestId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
}

