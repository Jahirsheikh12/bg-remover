import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy | ClearCut",
  description: "How ClearCut handles image processing data and account privacy.",
};

export default function PrivacyPage() {
  return (
    <div className="pt-28 pb-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Privacy Policy
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Effective date: February 22, 2026.
        </p>

        <div className="mt-10 space-y-8 text-sm leading-relaxed text-muted-foreground">
          <section>
            <h2 className="font-semibold text-foreground">What We Collect</h2>
            <p className="mt-2">
              We collect account details (name, email), billing metadata, and
              processing metadata (job status, timings, and quota usage). Image
              binaries are stored separately from account metadata.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-foreground">Image Retention</h2>
            <p className="mt-2">
              Uploaded originals and processed results are automatically deleted
              within 1 hour. After deletion, only metadata required for usage,
              billing, and operational auditing remains.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-foreground">Model Usage</h2>
            <p className="mt-2">
              ClearCut does not use customer images to train models. Processing
              is performed only to deliver requested results.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-foreground">Security</h2>
            <p className="mt-2">
              Data is encrypted in transit using HTTPS. Signed URLs are
              short-lived, and callback/webhook endpoints require signature
              validation to prevent unauthorized updates.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-foreground">Contact</h2>
            <p className="mt-2">
              For privacy questions, use the contact form at{" "}
              <Link href="/contact" className="text-primary hover:underline">
                /contact
              </Link>
              .
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
