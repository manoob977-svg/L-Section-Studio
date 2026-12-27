import React, { Suspense } from "react";
import { ShieldCheck } from "lucide-react";
import { AdSlot } from "@/components/AdSlot";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { EngineeringShell } from "@/components/EngineeringShell";
import { SiteFooter } from "@/components/SiteFooter";

export default function PrivacyPolicyPage() {
  return (
    <Suspense
      fallback={<div className="p-8 text-sm">Loading Privacy Policy...</div>}
    >
      <EngineeringShell allowPublicView>
        <div className="mx-auto max-w-[1200px] space-y-6 p-3 sm:p-6">
          <AdSlot slotId="top_banner" />

          <article className="space-y-5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-8">
            <Breadcrumbs
              items={[
                { label: "Home", href: "/" },
                { label: "Privacy Policy", href: "/privacy-policy" },
              ]}
            />

            <div className="flex items-center gap-2 text-emerald-600">
              <ShieldCheck className="h-5 w-5" />
              <span className="text-xs font-bold uppercase tracking-widest">
                Data Protection &amp; Cookies
              </span>
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Privacy Policy
            </h1>

            <p className="text-xs text-[var(--text-muted)]">
              Last Updated: December 2026 • Auto L-Section Studio
            </p>

            <div className="space-y-4 text-xs leading-relaxed text-[var(--text-muted)] sm:text-sm">
              <section className="space-y-1.5">
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  1. Information We Collect
                </h2>
                <p>
                  When you sign in with Google (Gmail) or Email via Supabase Authentication, we collect your name, email address, and basic session security metadata (IP address, approximate city/region, and browser/device type) to prevent unauthorized access and manage active packages.
                </p>
              </section>

              <section className="space-y-1.5">
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  2. Engineering Projects, OCR Files &amp; Payment Proofs
                </h2>
                <p>
                  Canal/Drain project tables, RD reaches, stamp configurations, and uploaded PDF/image OCR files are stored only when you save to Cloud or run AI OCR extraction. Payment Transaction IDs (TIDs) and receipt screenshots submitted for Raast or JazzCash verification are stored privately in Supabase for manual administrative approval.
                </p>
              </section>

              <section className="space-y-1.5">
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  3. Browser Local Storage &amp; Session Cookies
                </h2>
                <p>
                  Auto L-Section Studio uses browser <code>localStorage</code> and <code>sessionStorage</code> to preserve your active CAD sheet drafts, stamp logos, Manning&apos;s constants, and UI state locally, along with essential authentication cookies for keeping you signed in.
                </p>
              </section>

              <section className="space-y-1.5">
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  4. Third-Party Advertising (Adsterra) &amp; Cookies
                </h2>
                <p>
                  We display third-party advertisements served by <strong>Adsterra</strong> to help support free engineering tools such as the RD Interval Calculator and public guides. Adsterra and its advertising partners may use cookies, web beacons, or non-personally identifiable device signals to serve relevant ads and measure ad performance in accordance with their privacy policies.
                </p>
              </section>

              <section className="space-y-1.5">
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  5. Contact &amp; Data Deletion Requests
                </h2>
                <p>
                  You can delete your saved cloud projects anytime from the Cloud Projects modal inside the studio. To request full account or data removal, contact us at{" "}
                  <a
                    href="mailto:manoob977@gmail.com"
                    className="font-semibold text-[var(--brand-primary)] underline"
                  >
                    manoob977@gmail.com
                  </a>
                  .
                </p>
              </section>
            </div>
          </article>

          <AdSlot slotId="mid_rectangle" />
          <SiteFooter />
          <AdSlot slotId="bottom_banner" />
        </div>
      </EngineeringShell>
    </Suspense>
  );
}
