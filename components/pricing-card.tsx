"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Check, X, Sparkles, Loader2 } from "lucide-react";

interface PricingFeature {
  label: string;
  included: boolean;
}

interface PricingCardProps {
  name: string;
  description: string;
  price: string;
  period?: string;
  features: PricingFeature[];
  cta: string;
  popular?: boolean;
  className?: string;
  onCtaClick?: () => void;
  ctaLoading?: boolean;
  ctaDisabled?: boolean;
  currentPlan?: boolean;
}

export function PricingCard({
  name,
  description,
  price,
  period = "/mo",
  features,
  cta,
  popular = false,
  className,
  onCtaClick,
  ctaLoading = false,
  ctaDisabled = false,
  currentPlan = false,
}: PricingCardProps) {
  return (
    <div
      className={cn(
        "relative flex flex-col rounded-2xl border bg-card p-6 transition-all duration-300 hover:shadow-lg sm:p-8",
        popular
          ? "border-primary shadow-lg shadow-primary/10 scale-[1.02]"
          : "border-border hover:border-primary/30 hover:shadow-primary/5",
        className
      )}
    >
      {/* Popular badge */}
      {popular && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <div className="flex items-center gap-1 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground shadow-md shadow-primary/25">
            <Sparkles className="h-3 w-3" />
            Most Popular
          </div>
        </div>
      )}

      {/* Current plan badge */}
      {currentPlan && (
        <div className="absolute -top-3 right-4">
          <div className="rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            Current Plan
          </div>
        </div>
      )}

      <div className="mb-6">
        <h3 className="font-display text-lg font-bold">{name}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>

      <div className="mb-6">
        <div className="flex items-baseline gap-1">
          <span className="font-display text-4xl font-bold tracking-tight">
            {price}
          </span>
          {period && price !== "Custom" && (
            <span className="text-sm text-muted-foreground">{period}</span>
          )}
        </div>
      </div>

      <Button
        size="lg"
        variant={currentPlan ? "outline" : popular ? "default" : "outline"}
        className={cn(
          "mb-6 w-full text-sm font-semibold",
          popular && !currentPlan && "shadow-md shadow-primary/25"
        )}
        onClick={onCtaClick}
        disabled={ctaDisabled || ctaLoading || currentPlan}
      >
        {ctaLoading ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Processing...
          </>
        ) : currentPlan ? (
          "Current Plan"
        ) : (
          cta
        )}
      </Button>

      <div className="space-y-3">
        {features.map((feature, i) => (
          <div key={i} className="flex items-start gap-2.5">
            {feature.included ? (
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            ) : (
              <X className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground/40" />
            )}
            <span
              className={cn(
                "text-sm",
                !feature.included && "text-muted-foreground/60"
              )}
            >
              {feature.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
