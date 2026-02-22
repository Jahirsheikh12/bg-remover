"use client";

import * as React from "react";
import { PricingCard } from "@/components/pricing-card";
import { FAQAccordion } from "@/components/faq-accordion";
import { Button } from "@/components/ui/button";
import { Check, X, Sparkles } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAction } from "convex/react";
import { convexApi } from "@/lib/convex-api";

const plans = [
  {
    name: "Free",
    planKey: "free" as const,
    description: "Perfect for trying out ClearCut.",
    price: "$0",
    period: "/mo",
    cta: "Get Started",
    features: [
      { label: "1 image per month", included: true },
      { label: "Preview resolution (0.25 MP)", included: true },
      { label: "PNG download", included: true },
      { label: "Basic background colors", included: true },
      { label: "Web editor access", included: true },
      { label: "HD downloads", included: false },
      { label: "Priority job queue", included: false },
      { label: "Priority support", included: false },
    ],
  },
  {
    name: "Pro",
    planKey: "pro" as const,
    description: "For professionals and small teams.",
    price: "$9",
    period: "/mo",
    cta: "Subscribe to Pro",
    popular: true,
    features: [
      { label: "200 images per month", included: true },
      { label: "Full HD resolution (25 MP)", included: true },
      { label: "PNG, JPG, WebP downloads", included: true },
      { label: "Custom backgrounds & gradients", included: true },
      { label: "Web editor access", included: true },
      { label: "HD downloads", included: true },
      { label: "Priority job queue", included: true },
      { label: "Email support", included: true },
    ],
  },
  {
    name: "Enterprise",
    planKey: "enterprise" as const,
    description: "For large teams and high volume.",
    price: "Custom",
    period: "",
    cta: "Contact Sales",
    features: [
      { label: "Custom monthly volumes", included: true },
      { label: "Maximum resolution exports", included: true },
      { label: "All download formats", included: true },
      { label: "Advanced background library", included: true },
      { label: "HD & 4K downloads", included: true },
      { label: "Account management support", included: true },
      { label: "Dedicated support & SLA", included: true },
    ],
  },
];

const comparisonFeatures = [
  {
    feature: "Monthly images",
    free: "1",
    pro: "200",
    enterprise: "Custom",
  },
  {
    feature: "Max resolution",
    free: "0.25 MP",
    pro: "25 MP",
    enterprise: "Custom",
  },
  {
    feature: "Download formats",
    free: "PNG",
    pro: "PNG, JPG, WebP",
    enterprise: "All",
  },
  {
    feature: "Background options",
    free: "Basic colors",
    pro: "Colors, gradients, photos",
    enterprise: "Advanced library + custom",
  },
  {
    feature: "Edge refinement",
    free: "Auto only",
    pro: "Auto + manual brush",
    enterprise: "Advanced assist",
  },
  { feature: "Priority queue", free: false, pro: true, enterprise: true },
  { feature: "Custom onboarding", free: false, pro: false, enterprise: true },
  {
    feature: "Support",
    free: "Community",
    pro: "Email",
    enterprise: "Dedicated + SLA",
  },
];

const pricingFaqs = [
  {
    question: "Do I need a credit card to start?",
    answer:
      "No. You can start on the free plan without a card and upgrade to Pro whenever you need more monthly jobs or higher quality exports.",
  },
  {
    question: "What happens when I exceed my monthly limit?",
    answer:
      "New processing requests are blocked until your next monthly cycle or until you upgrade to a higher plan.",
  },
  {
    question: "Can I cancel anytime?",
    answer:
      "Absolutely. You can cancel or downgrade your subscription at any time. Your Pro features will remain active until the end of your billing period.",
  },
  {
    question: "Is Enterprise self-serve?",
    answer:
      "No. Enterprise plans are handled through our contact form so we can scope usage, security, and support requirements correctly.",
  },
  {
    question: "What payment methods do you accept?",
    answer:
      "Pro checkout supports the payment methods available in Dodo Payments checkout for your region. Enterprise billing is handled by sales.",
  },
];

export default function PricingPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const createCheckoutSession = useAction(convexApi.billing.createCheckoutSession);
  const [checkoutLoading, setCheckoutLoading] = React.useState<string | null>(
    null
  );

  const handleSubscribe = async (planKey: string) => {
    // Free plan - just sign up
    if (planKey === "free") {
      if (!user) {
        router.push("/login");
      } else {
        router.push("/#upload");
      }
      return;
    }

    if (planKey === "enterprise") {
      router.push("/contact");
      return;
    }

    // Must be logged in to subscribe
    if (!user) {
      toast.info("Please sign in to subscribe");
      router.push("/login");
      return;
    }

    // Already on this plan
    if (user.plan === planKey) {
      toast.info("You are already on this plan");
      return;
    }

    setCheckoutLoading(planKey);
    try {
      const data = await createCheckoutSession({
        plan: planKey as "pro" | "enterprise",
      });

      if (data.paymentLink) {
        // Redirect to DodoPayments checkout
        window.location.href = data.paymentLink;
      } else {
        toast.error("No payment link received");
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Something went wrong. Please try again.";
      toast.error(message);
    } finally {
      setCheckoutLoading(null);
    }
  };

  return (
    <div className="pt-28 pb-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-sm">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span className="font-medium text-primary">
              Simple, transparent pricing
            </span>
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
            Choose Your Plan
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground">
            Start free and scale as you grow. No hidden fees, no surprises.
          </p>
        </div>

        {/* Plan cards */}
        <div className="mx-auto mt-16 grid max-w-5xl gap-6 sm:grid-cols-3">
          {plans.map((plan) => (
            <PricingCard
              key={plan.name}
              name={plan.name}
              description={plan.description}
              price={plan.price}
              period={plan.period}
              features={plan.features}
              cta={plan.cta}
              popular={plan.popular}
              currentPlan={!isLoading && user?.plan === plan.planKey}
              ctaLoading={checkoutLoading === plan.planKey}
              ctaDisabled={checkoutLoading !== null}
              onCtaClick={() => handleSubscribe(plan.planKey)}
            />
          ))}
        </div>

        {/* Comparison table */}
        <div className="mx-auto mt-24 max-w-5xl">
          <h2 className="text-center font-display text-2xl font-bold">
            Feature Comparison
          </h2>

          <div className="mt-8 overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-[600px] text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="px-4 py-3 text-left font-medium text-muted-foreground">
                    Feature
                  </th>
                  <th className="px-4 py-3 text-center font-medium">Free</th>
                  <th className="px-4 py-3 text-center font-medium text-primary">
                    Pro
                  </th>
                  <th className="px-4 py-3 text-center font-medium">
                    Enterprise
                  </th>
                </tr>
              </thead>
              <tbody>
                {comparisonFeatures.map((row, i) => (
                  <tr
                    key={i}
                    className="border-b border-border transition-colors last:border-0 hover:bg-muted/30"
                  >
                    <td className="px-4 py-3 font-medium">{row.feature}</td>
                    {(["free", "pro", "enterprise"] as const).map((plan) => (
                      <td key={plan} className="px-4 py-3 text-center">
                        {row[plan] === true ? (
                          <Check className="mx-auto h-4 w-4 text-primary" />
                        ) : row[plan] === false ? (
                          <X className="mx-auto h-4 w-4 text-muted-foreground/30" />
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            {row[plan]}
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* FAQ */}
        <div className="mx-auto mt-24 max-w-3xl">
          <h2 className="text-center font-display text-2xl font-bold">
            Pricing FAQ
          </h2>
          <div className="mt-8">
            <FAQAccordion items={pricingFaqs} />
          </div>
        </div>

        {/* CTA */}
        <div className="mt-24 text-center">
          <h2 className="font-display text-2xl font-bold">
            Ready to get started?
          </h2>
          <p className="mt-2 text-muted-foreground">
            Join 150,000+ professionals who trust ClearCut.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Button
              size="lg"
              className="h-11 px-8 text-sm font-semibold shadow-lg shadow-primary/25"
              asChild
            >
              <Link href="/#upload">Start Free</Link>
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="h-11 px-8 text-sm"
              asChild
            >
              <Link href="/contact">Contact Sales</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
