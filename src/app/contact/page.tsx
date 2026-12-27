import React, { Suspense } from "react";
import Link from "next/link";
import {
  Clock,
  CreditCard,
  Mail,
  MessageSquare,
  Youtube,
} from "lucide-react";
import { AdSlot } from "@/components/AdSlot";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { EngineeringShell } from "@/components/EngineeringShell";
import { SiteFooter } from "@/components/SiteFooter";

export default function ContactPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading Contact...</div>}>
      <EngineeringShell allowPublicView>
        <div className="mx-auto max-w-[1200px] space-y-6 p-3 sm:p-6">
          <AdSlot slotId="top_banner" />

          <div className="space-y-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-8">
            <Breadcrumbs
              items={[
                { label: "Home", href: "/" },
                { label: "Contact", href: "/contact" },
              ]}
            />

            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--brand-primary)]/30 bg-[var(--brand-primary)]/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[var(--brand-primary)]">
              Support &amp; Inquiries
            </span>

            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Contact Auto L-Section Studio
            </h1>

            <p className="max-w-2xl text-sm leading-relaxed text-[var(--text-muted)]">
              Need help with Canal or Drain L-Section drafting, AI OCR extraction, Raast / JazzCash package activation, or custom department title blocks? Reach out through any of the official channels below.
            </p>

            <div className="grid grid-cols-1 gap-4 pt-2 md:grid-cols-2">
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-5">
                <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                  <Mail className="h-4 w-4 text-[var(--brand-primary)]" />
                  <span>Direct Email Support</span>
                </div>
                <p className="mt-2 text-xs text-[var(--text-muted)]">
                  For technical assistance, feedback, bug reports, or permanent customer discounts:
                </p>
                <a
                  href="mailto:manoob977@gmail.com?subject=Auto%20L-Section%20Studio%20Inquiry"
                  className="mt-3 inline-flex items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--brand-hover)]"
                >
                  <Mail className="h-3.5 w-3.5" />
                  <span>Email manoob977@gmail.com</span>
                </a>
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-5">
                <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                  <CreditCard className="h-4 w-4 text-amber-500" />
                  <span>Package &amp; Payment Verification</span>
                </div>
                <p className="mt-2 text-xs text-[var(--text-muted)]">
                  Already transferred via Raast ID or JazzCash? Submit your Transaction ID (TID) and receipt directly on the Pricing page for quick approval.
                </p>
                <Link
                  href="/pricing"
                  className="mt-3 inline-flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
                >
                  <Clock className="h-3.5 w-3.5 text-amber-500" />
                  <span>Open Pricing &amp; Payment Status</span>
                </Link>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                <MessageSquare className="h-4 w-4 text-sky-500" />
                <span>Official Engineering Social Channels</span>
              </div>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Watch Auto L-Section tutorials and reach out on YouTube, LinkedIn, Facebook, or Instagram:
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a
                  href="https://chat.whatsapp.com/KVEjQGGxHRKLtgzo0Wt17y"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-bold text-emerald-600 hover:bg-emerald-600 hover:text-white"
                >
                  <img
                    src="/whatsapp-logo.webp"
                    alt="WhatsApp Group"
                    width={16}
                    height={16}
                    className="h-4 w-4 object-contain"
                  />
                  WhatsApp Group (Queries)
                </a>
                <a
                  href="https://www.youtube.com/@irfansbe"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs font-bold text-red-600 hover:bg-red-600 hover:text-white"
                >
                  <Youtube className="h-3.5 w-3.5" />
                  YouTube (@irfansbe)
                </a>
                <a
                  href="https://www.linkedin.com/in/irfan-aslam-185068249"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-3.5 py-2 text-xs font-bold text-sky-600 hover:bg-sky-600 hover:text-white"
                >
                  LinkedIn
                </a>
                <a
                  href="https://www.facebook.com/irfanch550/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl border border-blue-500/30 bg-blue-500/10 px-3.5 py-2 text-xs font-bold text-blue-600 hover:bg-blue-600 hover:text-white"
                >
                  Facebook
                </a>
                <a
                  href="https://www.instagram.com/irfanch624/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl border border-pink-500/30 bg-pink-500/10 px-3.5 py-2 text-xs font-bold text-pink-600 hover:bg-pink-600 hover:text-white"
                >
                  Instagram
                </a>
              </div>
            </div>
          </div>

          <AdSlot slotId="mid_rectangle" />
          <SiteFooter />
          <AdSlot slotId="bottom_banner" />
        </div>
      </EngineeringShell>
    </Suspense>
  );
}
