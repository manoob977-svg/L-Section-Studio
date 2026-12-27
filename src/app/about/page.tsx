import React, { Suspense } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Calculator,
  Droplets,
  FileCode,
  Stamp,
  Waves,
} from "lucide-react";
import { AdSlot } from "@/components/AdSlot";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { EngineeringShell } from "@/components/EngineeringShell";
import { SiteFooter } from "@/components/SiteFooter";

export default function AboutPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading About...</div>}>
      <EngineeringShell allowPublicView>
        <div className="mx-auto max-w-[1200px] space-y-6 p-3 sm:p-6">
          <AdSlot slotId="top_banner" />

          <div className="space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-8">
            <Breadcrumbs
              items={[
                { label: "Home", href: "/" },
                { label: "About", href: "/about" },
              ]}
            />

            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--brand-primary)]/30 bg-[var(--brand-primary)]/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[var(--brand-primary)]">
              About Auto L-Section Studio
            </span>

            <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Built for Punjab Irrigation &amp; Drainage L-Section Engineering
            </h1>

            <p className="text-sm leading-relaxed text-[var(--text-muted)]">
              <strong>Auto L-Section Studio</strong> is a specialized web-based Civil &amp; Irrigation engineering platform designed to eliminate manual spreadsheet errors and repetitive CAD drafting when preparing Longitudinal Sections (L-Sections) for Canals, Distributaries, Minors, and Surface Drains.
            </p>

            <div className="grid grid-cols-1 gap-4 pt-3 md:grid-cols-2">
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4">
                <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                  <Waves className="h-4 w-4 text-sky-500" />
                  <span>New &amp; Revised Canal L-Sections</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                  Draft Main Canals, Branch Canals, and Distributaries with Lacey&apos;s Silt Factor (&lsquo;f&rsquo;), Full Supply Level (FSL), Bed Slope, Bank Top, and Last vs Proposed comparisons.
                </p>
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4">
                <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                  <Droplets className="h-4 w-4 text-emerald-500" />
                  <span>Drainage Network Profiles</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                  Plot Surface &amp; Sub-Drain longitudinal profiles with Outfall, Culvert, and W.C Crossing markers, Manning&apos;s open-channel velocity, and NSL terrain curves.
                </p>
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4">
                <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                  <Calculator className="h-4 w-4 text-cyan-500" />
                  <span>RD Interval Calculator &amp; AI OCR</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                  Generate station-by-station Bed Level &amp; FSL tables at 100, 250, 500, or 1000 ft intervals with odd-boundary snapping, plus AI Vision OCR extraction from PDFs and scanned images.
                </p>
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4">
                <div className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                  <FileCode className="h-4 w-4 text-amber-500" />
                  <span>AutoCAD DXF, Excel &amp; Title Block Stamps</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                  Export multi-layer AutoCAD <code>.DXF</code> drawings, 2-sheet formatted <code>.XLSX</code> workbooks, A3/Plotter PDFs, and customize Government of Punjab, Irrigation Department, NESPAK, or BARQAAB stamps.
                </p>
              </div>
            </div>
          </div>

          {/* Author Bio Card */}
          <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div className="flex items-start gap-4">
                <img
                  src="/ia-logo.png"
                  alt="Irfan Aslam — Auto L-Section Studio Creator"
                  width={60}
                  height={60}
                  className="h-14 w-14 shrink-0 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] object-contain p-1.5"
                />
                <div>
                  <div className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[var(--brand-primary)]">
                    <Award className="h-3.5 w-3.5" />
                    <span>Creator &amp; Lead Maintainer</span>
                  </div>
                  <h2 className="mt-0.5 text-lg font-bold text-[var(--text-primary)]">
                    Irfan Aslam
                  </h2>
                  <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[var(--text-muted)]">
                    Focused on automating Punjab Irrigation &amp; Drainage L-Section engineering workflows, RD interval computations, and CAD drawing production for consultants and field engineers.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Link
                  href="/calculator"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--brand-hover)]"
                >
                  <Calculator className="h-3.5 w-3.5" />
                  <span>Try Calculator</span>
                </Link>
                <Link
                  href="/stamps"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-2 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
                >
                  <Stamp className="h-3.5 w-3.5 text-amber-500" />
                  <span>Stamps Studio</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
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
