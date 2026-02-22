import type { Plan } from "@/lib/domain-types";

export const PLAN_LIMITS: Record<
  Plan,
  { imagesPerMonth: number; maxResolution: number; label: string }
> = {
  free: { imagesPerMonth: 1, maxResolution: 625, label: "Free" },
  pro: { imagesPerMonth: 200, maxResolution: 2000, label: "Pro" },
  enterprise: {
    imagesPerMonth: Number.MAX_SAFE_INTEGER,
    maxResolution: Number.MAX_SAFE_INTEGER,
    label: "Enterprise",
  },
};

export function monthKeyFromTimestamp(timestamp: number): string {
  const date = new Date(timestamp);
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

