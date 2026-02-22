export type Plan = "free" | "pro" | "enterprise";

export type SubscriptionStatus =
  | "active"
  | "cancelled"
  | "expired"
  | "on_hold";

export type JobStatus =
  | "queued"
  | "dispatched"
  | "processing"
  | "succeeded"
  | "failed"
  | "expired";

export type ReservationStatus = "reserved" | "consumed" | "released";

export interface AppUser {
  _id: string;
  authUserId: string;
  email: string;
  name: string;
  plan: Plan;
  subscriptionStatus: SubscriptionStatus;
  subscriptionId?: string;
  customerId?: string;
  imagesProcessed: number;
  createdAt: number;
  updatedAt: number;
}

