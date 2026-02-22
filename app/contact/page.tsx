"use client";

import * as React from "react";
import { useAction } from "convex/react";
import { Mail, Building2, MessageSquareText, Send } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { convexApi } from "@/lib/convex-api";

export default function ContactPage() {
  const { user } = useAuth();
  const submitLead = useAction(convexApi.contact.submitLead);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [name, setName] = React.useState(user?.name ?? "");
  const [email, setEmail] = React.useState(user?.email ?? "");
  const [company, setCompany] = React.useState("");
  const [useCase, setUseCase] = React.useState("");
  const [message, setMessage] = React.useState("");

  React.useEffect(() => {
    if (!user) return;
    setName((current) => current || user.name);
    setEmail((current) => current || user.email);
  }, [user]);

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      toast.error("Please complete name, email, and message.");
      return;
    }

    setIsSubmitting(true);
    try {
      await submitLead({
        name: name.trim(),
        email: email.trim(),
        company: company.trim() || undefined,
        useCase: useCase.trim() || undefined,
        message: message.trim(),
      });
      toast.success("Thanks. Our team will contact you shortly.");
      setCompany("");
      setUseCase("");
      setMessage("");
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : "Failed to submit contact form.";
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="pt-28 pb-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Contact Sales
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">
            Enterprise plans are configured through this form. Tell us about your
            team, volume, and support requirements.
          </p>
        </div>

        <form
          onSubmit={onSubmit}
          className="mt-10 space-y-5 rounded-2xl border border-border bg-card p-6 sm:p-8"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">Name</label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">Email</label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                required
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">
                Company
              </label>
              <div className="relative">
                <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Company name"
                  className="pl-10"
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-medium text-muted-foreground">
                Primary Use Case
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={useCase}
                  onChange={(e) => setUseCase(e.target.value)}
                  placeholder="E-commerce, marketing, catalog, etc."
                  className="pl-10"
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground">
              Message
            </label>
            <div className="relative">
              <MessageSquareText className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-muted-foreground" />
              <Textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="min-h-32 pl-10"
                placeholder="Share expected monthly volume, required turnaround time, and any security/compliance constraints."
                required
              />
            </div>
          </div>

          <Button
            type="submit"
            size="lg"
            className="w-full gap-2 text-sm font-semibold"
            disabled={isSubmitting}
          >
            <Send className="h-4 w-4" />
            {isSubmitting ? "Submitting..." : "Send Inquiry"}
          </Button>
        </form>
      </div>
    </div>
  );
}

