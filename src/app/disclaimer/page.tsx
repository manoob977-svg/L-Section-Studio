import React, { Suspense } from "react";
import { AlertTriangle } from "lucide-react";
import { AdSlot } from "@/components/AdSlot";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { EngineeringShell } from "@/components/EngineeringShell";
import { SiteFooter } from "@/components/SiteFooter";

export default function DisclaimerPage() {
  return (
    <Suspense
      fallback={<div className="p-8 text-sm">Loading Disclaimer...</div>}
    >
      <EngineeringShell allowPublicView>
        <div className="mx-auto max-w-[1200px] space-y-6 p-3 sm:p-6">
          <AdSlot slotId="top_banner" />

          <article className="space-y-5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-8">
            <Breadcrumbs
              items={[
                { label: "Home", href: "/" },
                { label: "Disclaimer", href: "/disclaimer" },
              ]}
            />

            <div className="flex items-center gap-2 text-amber-600">
              <AlertTriangle className="h-5 w-5" />
              <span className="text-xs font-bold uppercase tracking-widest">
                Legal &amp; Engineering Notice
              </span>
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Engineering &amp; Software Disclaimer
            </h1>

            <div className="space-y-4 text-xs leading-relaxed text-[var(--text-muted)] sm:text-sm">
              <section className="space-y-1.5">
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  1. Professional Engineering Verification Required
                </h2>
                <p>
                  <strong>Auto L-Section Studio</strong> is an engineering drafting and hydraulic calculation aid for Canal and Drain Longitudinal Sections, RD interval tables, Manning&apos;s open-channel velocity estimates, and AutoCAD <code>.DXF</code> / Excel / PDF formatting. All generated levels, slopes, velocities, drawings, and title blocks must be independently checked, verified, and approved by a qualified, licensed Civil or Irrigation Engineer before being used for tender documents, construction execution, or departmental submission.
                </p>
              </section>

              <section className="space-y-1.5">
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  2. AI OCR Extraction Accuracy
                </h2>
                <p>
                  When using the AI Vision OCR feature to extract L-Section tables from uploaded PDFs or images, optical character recognition can misread blurred, handwritten, or low-resolution figures. Users are solely responsible for reviewing all extracted numbers—especially cells flagged in amber for low confidence—prior to generating drawings or exporting files.
                </p>
              </section>

              <section className="space-y-1.5">
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  3. Department Logos &amp; Stamps
                </h2>
                <p>
                  Default department and consultant logos (such as Government of Punjab, Irrigation Department, NESPAK, and BARQAAB) are provided purely as convenience placeholders for official project drafting by authorized staff and consultants. Users are responsible for ensuring they have authorization to use any emblem, seal, or name on submitted drawings.
                </p>
              </section>

              <section className="space-y-1.5">
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  4. Limitation of Liability &amp; External Advertisements
                </h2>
                <p>
                  This software is provided &ldquo;as is&rdquo; without warranties of any kind. Auto L-Section Studio and its creator shall not be held liable for any direct, indirect, or consequential project damages resulting from unverified design inputs or third-party advertisements displayed on the site.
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
