import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service | ClearCut",
  description: "Terms governing use of the ClearCut web application.",
};

export default function TermsPage() {
  return (
    <div className="pt-28 pb-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Terms of Service
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Effective date: February 22, 2026.
        </p>

        <div className="mt-10 space-y-8 text-sm leading-relaxed text-muted-foreground">
          <section>
            <h2 className="font-semibold text-foreground">Service Scope</h2>
            <p className="mt-2">
              ClearCut is a web-only background removal and editing product. No
              public API service is offered under these terms.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-foreground">Accounts</h2>
            <p className="mt-2">
              You are responsible for account credentials and all activity under
              your account. Processing features require an authenticated user.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-foreground">Plans and Billing</h2>
            <p className="mt-2">
              Paid plans renew based on your checkout terms unless cancelled.
              Enterprise plans are sales-assisted and not self-serve through web
              checkout.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-foreground">Content and Usage</h2>
            <p className="mt-2">
              You must have rights to uploaded content. Illegal content,
              abusive traffic, and attempts to bypass quotas or security
              controls are prohibited.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-foreground">Data Retention</h2>
            <p className="mt-2">
              Uploaded and processed binaries are deleted automatically within 1
              hour. Metadata may remain for operational and billing records.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-foreground">Liability</h2>
            <p className="mt-2">
              The service is provided on an as-available basis. To the extent
              permitted by law, ClearCut is not liable for indirect or
              consequential damages.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

