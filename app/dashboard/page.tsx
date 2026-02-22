"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { PLAN_LIMITS } from "@/lib/plans";
import { useAction } from "convex/react";
import { convexApi } from "@/lib/convex-api";
import {
  Crown,
  Image as ImageIcon,
  Settings,
  ArrowRight,
  Wand2,
  Loader2,
  Sparkles,
  BarChart3,
  CreditCard,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

export default function DashboardPage() {
  const router = useRouter();
  const { user, isLoading, logout } = useAuth();
  const createPortalSession = useAction(convexApi.billing.createPortalSession);
  const [portalLoading, setPortalLoading] = React.useState(false);

  React.useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login");
    }
  }, [user, isLoading, router]);

  const handleManageSubscription = async () => {
    setPortalLoading(true);
    try {
      const data = await createPortalSession({});
      if (data.url) {
        window.open(data.url, "_blank");
      } else {
        toast.error(data.error || "Could not open customer portal");
      }
    } catch {
      toast.error("Failed to open customer portal");
    } finally {
      setPortalLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    router.push("/");
    toast.success("Logged out successfully");
  };

  if (isLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center pt-14">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  const planInfo = PLAN_LIMITS[user.plan];
  const usage = user.usage;
  const usagePercent =
    usage.limit !== Number.MAX_SAFE_INTEGER
      ? Math.round((usage.used / usage.limit) * 100)
      : 0;

  return (
    <div className="pt-28 pb-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold sm:text-3xl">
              Welcome, {user.name.split(" ")[0]}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage your account and subscription
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={handleLogout}>
            Sign Out
          </Button>
        </div>

        {/* Plan badge */}
        <div className="mt-8 flex items-center gap-3 rounded-xl border border-border bg-card p-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <Crown className="h-6 w-6 text-primary" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg font-bold">
                {planInfo.label} Plan
              </h2>
              {user.plan !== "free" && (
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-primary">
                  {user.subscriptionStatus}
                </span>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              {user.plan === "free"
                ? "1 free image per month at preview resolution"
                : user.plan === "pro"
                  ? "200 images/month at full HD resolution"
                  : "Unlimited images at maximum resolution"}
            </p>
          </div>
          {user.plan === "free" ? (
            <Button size="lg" className="gap-2 text-sm font-semibold" asChild>
              <Link href="/pricing">
                <Sparkles className="h-3.5 w-3.5" />
                Upgrade
              </Link>
            </Button>
          ) : (
            <Button
              variant="outline"
              size="lg"
              className="gap-2 text-sm"
              onClick={handleManageSubscription}
              disabled={portalLoading}
            >
              {portalLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Settings className="h-3.5 w-3.5" />
              )}
              Manage
            </Button>
          )}
        </div>

        {/* Stats grid */}
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {/* Usage */}
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <BarChart3 className="h-4 w-4" />
              Monthly Usage
            </div>
            <div className="mt-3">
              <div className="flex items-baseline gap-1">
                <span className="font-display text-2xl font-bold">
                  {usage.used}
                </span>
                <span className="text-sm text-muted-foreground">
                  / {usage.limit === Number.MAX_SAFE_INTEGER ? "∞" : usage.limit}
                </span>
              </div>
              {usage.limit !== Number.MAX_SAFE_INTEGER && (
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${Math.min(usagePercent, 100)}%` }}
                  />
                </div>
              )}
              <p className="mt-2 text-xs text-muted-foreground">
                {usage.remaining === Number.MAX_SAFE_INTEGER
                  ? "Unlimited images remaining"
                  : `${usage.remaining} images remaining this month`}
              </p>
            </div>
          </div>

          {/* Total processed */}
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <ImageIcon className="h-4 w-4" />
              Total Processed
            </div>
            <div className="mt-3">
              <span className="font-display text-2xl font-bold">
                {user.imagesProcessed}
              </span>
              <p className="mt-2 text-xs text-muted-foreground">
                Lifetime images processed
              </p>
            </div>
          </div>

          {/* Subscription */}
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <CreditCard className="h-4 w-4" />
              Subscription
            </div>
            <div className="mt-3">
              <span className="font-display text-2xl font-bold capitalize">
                {user.plan}
              </span>
              <p className="mt-2 text-xs text-muted-foreground">
                {user.subscriptionId
                  ? `ID: ${user.subscriptionId.slice(0, 16)}...`
                  : "No active subscription"}
              </p>
            </div>
          </div>
        </div>

        {/* Quick actions */}
        <div className="mt-8">
          <h3 className="text-sm font-semibold">Quick Actions</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Link
              href="/#upload"
              className="group flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-all hover:border-primary/30 hover:shadow-md"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 transition-colors group-hover:bg-primary/20">
                <ImageIcon className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold">Remove Background</p>
                <p className="text-xs text-muted-foreground">
                  Upload and process an image
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1" />
            </Link>

            <Link
              href="/tools"
              className="group flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-all hover:border-primary/30 hover:shadow-md"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 transition-colors group-hover:bg-primary/20">
                <Wand2 className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold">Creative Tools</p>
                <p className="text-xs text-muted-foreground">
                  Explore web workflows
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>

        {/* Account info */}
        <div className="mt-8 rounded-xl border border-border bg-card p-5">
          <h3 className="text-sm font-semibold">Account Details</h3>
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Email</span>
              <span className="font-medium">{user.email}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Name</span>
              <span className="font-medium">{user.name}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Member since</span>
              <span className="font-medium">
                {new Date(user.createdAt).toLocaleDateString()}
              </span>
            </div>
            {user.customerId && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Customer ID</span>
                <span className="font-mono text-xs">{user.customerId}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
