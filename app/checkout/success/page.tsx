"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { CheckCircle2, ArrowRight, Loader2, Sparkles } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";

export default function CheckoutSuccessPage() {
  const { user, refreshUser } = useAuth();
  const router = useRouter();
  const [refreshed, setRefreshed] = React.useState(false);

  React.useEffect(() => {
    if (!user) {
      router.push("/login?redirect=/checkout/success");
      return;
    }

    // Poll for subscription activation (webhooks may take a moment)
    let attempts = 0;
    const maxAttempts = 10;

    const poll = async () => {
      attempts++;
      await refreshUser();
      setRefreshed(true);
    };

    // First refresh after 2s, then every 3s for up to 30s
    const timer = setTimeout(poll, 2000);
    const interval = setInterval(() => {
      if (attempts < maxAttempts) {
        poll();
      }
    }, 3000);

    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, [refreshUser, user, router]);

  return (
    <div className="flex min-h-screen items-center justify-center px-4 pt-14">
      <div className="pointer-events-none fixed inset-0">
        <div className="dot-grid absolute inset-0 opacity-30" />
      </div>

      <div className="relative max-w-md text-center animate-scale-in">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 animate-pulse-glow">
          <CheckCircle2 className="h-10 w-10 text-primary" />
        </div>

        <h1 className="font-display text-3xl font-bold">
          Payment Successful!
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Your subscription is now active. You can start using all{" "}
          {user?.plan === "enterprise" ? "Enterprise" : "Pro"} features immediately.
        </p>

        {user?.plan && user.plan !== "free" && (
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            <Sparkles className="h-3 w-3" />
            {user.plan.charAt(0).toUpperCase() + user.plan.slice(1)} Plan Active
          </div>
        )}

        {!refreshed ? (
          <div className="mt-6 flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" />
            Activating your account...
          </div>
        ) : (
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Button
              size="lg"
              className="gap-2 text-sm font-semibold"
              asChild
            >
              <Link href="/dashboard">
                Go to Dashboard
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button variant="outline" size="lg" className="text-sm" asChild>
              <Link href="/#upload">Start Editing</Link>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
