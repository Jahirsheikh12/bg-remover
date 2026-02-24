import { ConvexHttpClient } from "convex/browser";

export function requireServerEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not configured`);
  }
  return value;
}

export function createConvexAdminClient() {
  const convexUrl = requireServerEnv("NEXT_PUBLIC_CONVEX_URL");
  const adminKey = requireServerEnv("CONVEX_ADMIN_KEY");

  const client = new ConvexHttpClient(convexUrl);
  (
    client as ConvexHttpClient & {
      setAdminAuth: (token: string) => void;
    }
  ).setAdminAuth(adminKey);
  return client;
}
