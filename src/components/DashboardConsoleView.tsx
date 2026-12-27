"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Calculator,
  CheckCircle2,
  Clock,
  Cloud,
  Droplets,
  FileCode,
  FileSpreadsheet,
  GitBranch,
  HelpCircle,
  Layers,
  Settings,
  Sparkles,
  Stamp,
  Waves,
} from "lucide-react";
import { AdSlot } from "@/components/AdSlot";
import { useAccessStatus } from "@/components/EngineeringShell";
import { PageHeaderBanner } from "@/components/PageHeaderBanner";
import { SiteFooter } from "@/components/SiteFooter";
import { formatRemainingTime, PAID_PLANS } from "@/lib/plans";
import { getThemeImageSrc } from "@/lib/storage";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { useUiTheme } from "@/lib/use-ui-theme";
import type { UnifiedSavedProject } from "@/types/l-section";

const ENGINEERING_FAQS = [
  {
    question:
      "What does Auto L-Section Studio calculate and export for Canals & Drains?",
    answer:
      "Auto L-Section Studio generates contract-grade New and Revised longitudinal sections for Main Canals, Branch Canals, Distributaries, and Surface Drains with Bed Level, Full Supply Level (FSL), Bank Level, Manning's Velocity, Lacey's 'f', NSL terrain profiles, multi-layer AutoCAD .DXF export, 2-sheet formatted Excel (.XLSX), and A3/Plotter PDF drawings.",
  },
  {
    question:
      "How does the RD Interval Calculator handle odd reach boundaries?",
    answer:
      "The Interval Calculator supports 100, 250, 500, and 1000 ft (or custom) RD intervals, preserves odd reach boundaries (such as RD 11+400 or 13+884) in red-bold milestones, snaps subsequent stations to clean interval multiples, and pushes calculated stations directly to the Canal or Drain CAD Drawing Studio.",
  },
  {
    question:
      "Can I extract L-Section tables from scanned PDFs or photos using AI OCR?",
    answer:
      "Yes. Upload a PDF, JPEG, PNG, or WEBP design table in the Interval Calculator to extract reaches automatically with confidence scoring, review any low-confidence cells highlighted in amber, and export immediately to Excel, PDF, or CAD.",
  },
  {
    question: "How can engineers activate paid access packages in PKR?",
    answer:
      "Sign in with Gmail or Email, select a 1 Day (Rs. 5,000), 3 Days (Rs. 12,000), or 5 Days (Rs. 20,000) package on the Pricing page, pay via Raast ID or JazzCash, and submit your Transaction ID (TID) for fast admin verification.",
  },
];

interface DashboardConsoleViewProps {
  showExtendedSections?: boolean;
}

export function DashboardConsoleView({
  showExtendedSections = false,
}: DashboardConsoleViewProps) {
  const { accessStatus } = useAccessStatus();
  const theme = useUiTheme();
  const isLight = theme === "light";
  const [recentProjects, setRecentProjects] = useState<UnifiedSavedProject[]>(
    []
  );
  const supabaseReady = isSupabaseConfigured();

  useEffect(() => {
    if (!supabaseReady || !accessStatus.authenticated) return;
    fetch("/api/projects")
      .then((r) => (r.ok ? r.json() : { projects: [] }))
      .then((data) => setRecentProjects((data.projects ?? []).slice(0, 4)))
      .catch(() => {});
  }, [supabaseReady, accessStatus.authenticated]);

  return (
    <div className="mx-auto max-w-[1520px] space-y-5 p-3 sm:space-y-6 sm:p-6">
      {/* Ad Slot 1: Responsive Leaderboard (728x90 Desktop / 320x50 Mobile) */}
      <AdSlot slotId="top_banner" />

      {/* Main Dashboard Digital Engineering Banner (Image 2 Layout) */}
      <PageHeaderBanner
        badge="ENGINEERING COMMAND DASHBOARD"
        title="Unified Canal & Drain L-Section Engineering Console"
        subtitle="Select an engineering module below to draft New or Revised Canal & Drain L-Sections, run station-by-station Interval Calculations with AI OCR, configure Title Block Stamps & Seals, or calibrate Hydraulic Constants."
        imageSrc="/images/dashboard-banner.webp"
        imageAlt="Engineering Command Dashboard Digital Illustration"
        breadcrumbs={
          showExtendedSections
            ? [{ label: "Home", href: "/" }]
            : [
                { label: "Home", href: "/" },
                { label: "Dashboard", href: "/dashboard" },
              ]
        }
        actions={
          <>
            <Link
              href="/canal?mode=new"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-3.5 py-2 text-xs font-bold text-white hover:bg-[var(--brand-hover)]"
            >
              <Waves className="h-3.5 w-3.5" />
              Quick Start: Canal
            </Link>
            <Link
              href="/drain?mode=new"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3.5 py-2 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
            >
              <Droplets className="h-3.5 w-3.5 text-teal-500" />
              Quick Start: Drain
            </Link>
            <Link
              href="/calculator"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3.5 py-2 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
            >
              <Calculator className="h-3.5 w-3.5 text-sky-500" />
              Interval Calculator
            </Link>
          </>
        }
      />

      {/* Active License / Pending Verification Strip (Hidden for unpaid preview) */}
      {accessStatus.authenticated &&
        !accessStatus.isAdmin &&
        ((accessStatus.hasActiveAccess && accessStatus.subscription) ||
          accessStatus.latestRequest?.status === "pending") && (
          <div
            className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs ${
              accessStatus.hasActiveAccess && accessStatus.subscription
                ? "border-emerald-500/40 bg-[var(--ok-bg)] text-[var(--ok-fg)]"
                : "border-amber-500/40 bg-[var(--warn-bg)] text-[var(--warn-fg)]"
            }`}
          >
            {accessStatus.hasActiveAccess && accessStatus.subscription ? (
              <>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>
                    <strong>Active Package:</strong>{" "}
                    {accessStatus.subscription.plan_name} •{" "}
                    <strong>
                      {formatRemainingTime(accessStatus.subscription.expires_at)}
                    </strong>{" "}
                    (Expires{" "}
                    {new Date(
                      accessStatus.subscription.expires_at
                    ).toLocaleString()}
                    )
                  </span>
                </div>
                <Link
                  href="/pricing"
                  className="rounded-lg border border-emerald-500/40 px-3 py-1 font-bold hover:bg-emerald-500/15"
                >
                  Extend Package
                </Link>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2.5">
                  <Clock className="h-4 w-4 shrink-0" />
                  <span>
                    <strong>Payment Pending Admin Verification:</strong>{" "}
                    {accessStatus.latestRequest?.duration_days} Day(s) Plan (PKR{" "}
                    {accessStatus.latestRequest?.amount_pkr.toLocaleString()}) •
                    TID:{" "}
                    <span className="font-mono font-bold">
                      {accessStatus.latestRequest?.transaction_id}
                    </span>
                  </span>
                </div>
                <Link
                  href="/pricing"
                  className="rounded-lg bg-amber-600 px-3 py-1 font-bold text-white hover:bg-amber-700"
                >
                  View Payment Status
                </Link>
              </>
            )}
          </div>
        )}

      {/* Primary Engineering Module Boxes Grid (Exact Image 2 6-Box Layout) */}
      <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-3">
        {/* BOX 1: CANAL L-SECTION */}
        <div className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-sm transition hover:border-sky-500/50 hover:shadow-lg">
          <div
            className={`relative aspect-[16/9] w-full overflow-hidden ${
              isLight ? "bg-slate-50" : "bg-slate-950"
            }`}
          >
            <img
              src={getThemeImageSrc("/images/canal-lsection.webp", theme)}
              alt="Canal L-Section Blueprint"
              width={1344}
              height={756}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            />
            {!isLight && (
              <>
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent" />
                <div className="absolute bottom-3 left-4 flex items-center gap-2">
                  <span className="rounded-lg bg-sky-500/20 p-1.5 text-sky-300 backdrop-blur-xs">
                    <Waves className="h-4 w-4" />
                  </span>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-sky-300">
                      Irrigation Channel
                    </span>
                    <h2 className="text-base font-bold text-white">
                      Canal L-Section
                    </h2>
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="flex flex-1 flex-col justify-between p-4">
            <div>
              {isLight && (
                <h2 className="mb-1 text-sm font-bold text-[var(--text-primary)]">
                  Canal L-Section CAD Studio
                </h2>
              )}
              <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                Longitudinal section drafting for Main Canals, Branch Canals &amp; Distributaries with Lacey&apos;s &lsquo;f&rsquo;, FSL, Bed Slope, Bank Level, and AutoCAD DXF export.
              </p>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <Link
                href="/canal?mode=new"
                className="flex items-center justify-between rounded-xl border border-[var(--brand-primary)]/40 bg-[var(--brand-primary)]/10 px-3 py-2.5 text-xs font-bold text-[var(--brand-primary)] transition hover:bg-[var(--brand-primary)] hover:text-white"
              >
                <span>New L-Section</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/canal?mode=revised"
                className="flex items-center justify-between rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 text-xs font-bold text-amber-500 transition hover:bg-amber-600 hover:text-white"
              >
                <span>Revised L-Section</span>
                <GitBranch className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* BOX 2: DRAIN L-SECTION */}
        <div className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-sm transition hover:border-emerald-500/50 hover:shadow-lg">
          <div
            className={`relative aspect-[16/9] w-full overflow-hidden ${
              isLight ? "bg-slate-50" : "bg-slate-950"
            }`}
          >
            <img
              src={getThemeImageSrc("/images/drain-lsection.webp", theme)}
              alt="Drain L-Section Blueprint"
              width={1344}
              height={756}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            />
            {!isLight && (
              <>
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent" />
                <div className="absolute bottom-3 left-4 flex items-center gap-2">
                  <span className="rounded-lg bg-emerald-500/20 p-1.5 text-emerald-300 backdrop-blur-xs">
                    <Droplets className="h-4 w-4" />
                  </span>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-300">
                      Drainage Network
                    </span>
                    <h2 className="text-base font-bold text-white">
                      Drain L-Section
                    </h2>
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="flex flex-1 flex-col justify-between p-4">
            <div>
              {isLight && (
                <h2 className="mb-1 text-sm font-bold text-[var(--text-primary)]">
                  Drain L-Section CAD Studio
                </h2>
              )}
              <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                Drainage project engineering console with Outfall, Culvert &amp; W.C Crossing markers, Manning&apos;s Velocity, NSL profile, and Last vs Proposed comparisons.
              </p>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <Link
                href="/drain?mode=new"
                className="flex items-center justify-between rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2.5 text-xs font-bold text-emerald-500 transition hover:bg-emerald-600 hover:text-white"
              >
                <span>New L-Section</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/drain?mode=revised"
                className="flex items-center justify-between rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 text-xs font-bold text-amber-500 transition hover:bg-amber-600 hover:text-white"
              >
                <span>Revised L-Section</span>
                <GitBranch className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* BOX 3: L-SECTION INTERVAL CALCULATION & AI OCR */}
        <div className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-sm transition hover:border-cyan-500/50 hover:shadow-lg">
          <div
            className={`relative aspect-[16/9] w-full overflow-hidden ${
              isLight ? "bg-slate-50" : "bg-slate-950"
            }`}
          >
            <img
              src={getThemeImageSrc("/images/interval-calc.webp", theme)}
              alt="Interval Calculation and AI OCR"
              width={1344}
              height={756}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            />
            {!isLight && (
              <>
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent" />
                <div className="absolute bottom-3 left-4 flex items-center gap-2">
                  <span className="rounded-lg bg-cyan-500/20 p-1.5 text-cyan-300 backdrop-blur-xs">
                    <Calculator className="h-4 w-4" />
                  </span>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-cyan-300">
                      Data Picker &amp; AI OCR
                    </span>
                    <h2 className="text-base font-bold text-white">
                      Interval Calculation
                    </h2>
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="flex flex-1 flex-col justify-between p-4">
            <div>
              {isLight && (
                <h2 className="mb-1 text-sm font-bold text-[var(--text-primary)]">
                  RD Interval Calculation &amp; AI OCR
                </h2>
              )}
              <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                Calculate L-Section stations by interval (100, 250, 500, 1000 ft) with odd-boundary snapping, AI PDF/Image OCR extraction, Excel/PDF export, and CAD Studio push.
              </p>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <Link
                href="/calculator"
                className="flex items-center justify-between rounded-xl bg-cyan-600 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-cyan-700"
              >
                <span>Open Calculator</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/calculator"
                className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2.5 text-xs font-bold text-[var(--text-primary)] transition hover:bg-[var(--bg-muted)]"
              >
                <span>AI OCR Scan</span>
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              </Link>
            </div>
          </div>
        </div>

        {/* BOX 4: TITLE BLOCK & STAMPS CONFIGURATION */}
        <div className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-sm transition hover:border-amber-500/50 hover:shadow-lg">
          <div
            className={`relative aspect-[16/9] w-full overflow-hidden ${
              isLight ? "bg-slate-50" : "bg-slate-950"
            }`}
          >
            <img
              src={getThemeImageSrc("/images/stamps-config.webp", theme)}
              alt="Title Block Stamps and Seals"
              width={1344}
              height={756}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            />
            {!isLight && (
              <>
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent" />
                <div className="absolute bottom-3 left-4 flex items-center gap-2">
                  <span className="rounded-lg bg-amber-500/20 p-1.5 text-amber-300 backdrop-blur-xs">
                    <Stamp className="h-4 w-4" />
                  </span>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
                      CAD Title Block
                    </span>
                    <h2 className="text-base font-bold text-white">
                      Stamps &amp; Seals Studio
                    </h2>
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="flex flex-1 flex-col justify-between p-4">
            <div>
              {isLight && (
                <h2 className="mb-1 text-sm font-bold text-[var(--text-primary)]">
                  Stamps &amp; Seals Studio
                </h2>
              )}
              <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                Customize Government &amp; Consultant stamps, upload official logos, configure Drawn / Checked / Approved credits, fonts, box widths, and Drawing Numbers.
              </p>
            </div>

            <div className="mt-4">
              <Link
                href="/stamps"
                className="flex w-full items-center justify-between rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs font-bold text-amber-500 transition hover:bg-amber-600 hover:text-white"
              >
                <span>Configure Stamps &amp; Title Block</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* BOX 5: SETTINGS, HYDRAULIC CONSTANTS & FORMULAS */}
        <div className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-sm transition hover:border-indigo-500/50 hover:shadow-lg">
          <div
            className={`relative aspect-[16/9] w-full overflow-hidden ${
              isLight ? "bg-slate-50" : "bg-slate-950"
            }`}
          >
            <img
              src={getThemeImageSrc("/images/settings-hydraulics.webp", theme)}
              alt="Settings and Hydraulic Constants"
              width={1344}
              height={756}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            />
            {!isLight && (
              <>
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent" />
                <div className="absolute bottom-3 left-4 flex items-center gap-2">
                  <span className="rounded-lg bg-indigo-500/20 p-1.5 text-indigo-300 backdrop-blur-xs">
                    <Settings className="h-4 w-4" />
                  </span>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-300">
                      Calibration &amp; Docs
                    </span>
                    <h2 className="text-base font-bold text-white">
                      Settings &amp; Formulas
                    </h2>
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="flex flex-1 flex-col justify-between p-4">
            <div>
              {isLight && (
                <h2 className="mb-1 text-sm font-bold text-[var(--text-primary)]">
                  Settings &amp; Hydraulic Formulas
                </h2>
              )}
              <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                Set Manning&apos;s Roughness (n) for Canal &amp; Drain, toggle Light/Dark UI &amp; CAD Sheet themes, sync settings to Supabase, and view engineering equations.
              </p>
            </div>

            <div className="mt-4">
              <Link
                href="/settings"
                className="flex w-full items-center justify-between rounded-xl border border-indigo-500/40 bg-indigo-500/10 px-4 py-2.5 text-xs font-bold text-indigo-500 transition hover:bg-indigo-600 hover:text-white"
              >
                <span>Open Settings &amp; Formulas</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* BOX 6: SUPABASE CLOUD PROJECTS & CAPABILITIES SUMMARY */}
        <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-sm">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="rounded-lg bg-[var(--brand-primary)]/15 p-2 text-[var(--brand-primary)]">
                  <Cloud className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-[var(--text-primary)]">
                    Cloud &amp; CAD Exports
                  </h2>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {supabaseReady
                      ? "Supabase Connected"
                      : "Local Mode (Supabase Ready)"}
                  </p>
                </div>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                  supabaseReady
                    ? "bg-[var(--ok-bg)] text-[var(--ok-fg)]"
                    : "bg-[var(--warn-bg)] text-[var(--warn-fg)]"
                }`}
              >
                {supabaseReady ? "Online" : "Local"}
              </span>
            </div>

            {recentProjects.length > 0 ? (
              <div className="mt-4 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Recent Cloud Projects
                </p>
                {recentProjects.map((p) => (
                  <Link
                    key={p.id}
                    href={
                      p.category === "interval-calc"
                        ? "/calculator"
                        : p.category.includes("canal")
                          ? `/canal?mode=${p.category.includes("revised") ? "revised" : "new"}`
                          : `/drain?mode=${p.category.includes("revised") ? "revised" : "new"}`
                    }
                    className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-xs hover:bg-[var(--bg-muted)]"
                  >
                    <span className="truncate font-semibold text-[var(--text-primary)]">
                      {p.title}
                    </span>
                    <span className="ml-2 shrink-0 text-[10px] uppercase text-[var(--brand-primary)]">
                      {p.category}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="mt-4 space-y-2.5 text-xs text-[var(--text-muted)]">
                <div className="flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-2.5">
                  <FileCode className="h-4 w-4 shrink-0 text-emerald-500" />
                  <span>Multi-sheet AutoCAD DXF Layer Export</span>
                </div>
                <div className="flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-2.5">
                  <FileSpreadsheet className="h-4 w-4 shrink-0 text-sky-500" />
                  <span>Excel Copy-Paste &amp; Formatted .XLSX</span>
                </div>
                <div className="flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-2.5">
                  <Layers className="h-4 w-4 shrink-0 text-amber-500" />
                  <span>A3 Landscape CAD &amp; A4/Legal Cal PDF</span>
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2">
            <a
              href="https://www.youtube.com/@irfansbe"
              target="_blank"
              rel="noopener noreferrer"
              title="YouTube"
              aria-label="YouTube"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-red-500/30 bg-red-500/10 text-red-400 transition duration-200 hover:-translate-y-0.5 hover:bg-red-600 hover:text-white"
            >
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
                <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31.4 31.4 0 0 0 24 12a31.4 31.4 0 0 0-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z" />
              </svg>
            </a>

            <a
              href="https://www.facebook.com/irfanch550/"
              target="_blank"
              rel="noopener noreferrer"
              title="Facebook"
              aria-label="Facebook"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-blue-500/30 bg-blue-500/10 text-blue-400 transition duration-200 hover:-translate-y-0.5 hover:bg-blue-600 hover:text-white"
            >
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
                <path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.78-3.89 1.1 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.45 2.89h-2.33v6.99A10 10 0 0 0 22 12z" />
              </svg>
            </a>

            <a
              href="https://www.instagram.com/irfanch624/"
              target="_blank"
              rel="noopener noreferrer"
              title="Instagram"
              aria-label="Instagram"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-pink-500/30 bg-pink-500/10 text-pink-400 transition duration-200 hover:-translate-y-0.5 hover:bg-pink-600 hover:text-white"
            >
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
                <path d="M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9zm4.5 3.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zm0 2a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zm5.25-2.75a1 1 0 1 1 0 2 1 1 0 0 1 0-2z" />
              </svg>
            </a>

            <a
              href="https://www.linkedin.com/in/irfan-aslam-185068249"
              target="_blank"
              rel="noopener noreferrer"
              title="LinkedIn"
              aria-label="LinkedIn"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-sky-500/30 bg-sky-500/10 text-sky-400 transition duration-200 hover:-translate-y-0.5 hover:bg-sky-600 hover:text-white"
            >
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
                <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14zm-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75zM6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68zm1.39 9.94v-8.37H5.5v8.37h2.77z" />
              </svg>
            </a>

            <a
              href="https://www.pinterest.com/iffy624/_created/"
              target="_blank"
              rel="noopener noreferrer"
              title="Pinterest"
              aria-label="Pinterest"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-rose-500/30 bg-rose-500/10 text-rose-400 transition duration-200 hover:-translate-y-0.5 hover:bg-rose-600 hover:text-white"
            >
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current" aria-hidden="true">
                <path d="M12 2a10 10 0 0 0-3.64 19.31c-.05-.83-.1-2.1.02-3 .11-.82.7-5.22.7-5.22s-.18-.36-.18-.89c0-.83.48-1.45 1.08-1.45.51 0 .76.38.76.84 0 .51-.33 1.28-.5 1.99-.14.6.3 1.09.89 1.09 1.07 0 1.89-1.13 1.89-2.75 0-1.44-1.03-2.44-2.51-2.44-1.71 0-2.71 1.28-2.71 2.61 0 .52.2 1.07.45 1.37.05.06.06.11.04.17l-.17.68c-.03.11-.09.14-.21.08-.77-.36-1.25-1.49-1.25-2.4 0-1.95 1.42-3.75 4.09-3.75 2.15 0 3.82 1.53 3.82 3.58 0 2.14-1.35 3.86-3.22 3.86-.63 0-1.22-.33-1.42-.71l-.39 1.48c-.14.54-.52 1.22-.77 1.63A10 10 0 1 0 12 2z" />
              </svg>
            </a>
          </div>
        </div>
      </div>

      {/* Ad Slot 2: In-Content Medium Rectangle (300x250 Mobile + Laptop) */}
      <AdSlot slotId="mid_rectangle" />

      {/* Extended Public SEO Sections (Pricing, Author Bio, FAQ, Footer) on Homepage */}
      {showExtendedSections && (
        <div className="space-y-6 pt-2">
          {/* PKR Packages */}
          <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-amber-600">
                  Access Packages (PKR)
                </span>
                <h2 className="text-base font-bold sm:text-lg">
                  Raast ID &amp; JazzCash Plans
                </h2>
              </div>
              <Link
                href="/pricing"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-3.5 py-2 text-xs font-bold text-white hover:bg-[var(--brand-hover)]"
              >
                <span>View &amp; Activate</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {PAID_PLANS.map((plan) => (
                <div
                  key={plan.id}
                  className="flex flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase text-[var(--brand-primary)]">
                        {plan.durationDays}{" "}
                        {plan.durationDays === 1 ? "Day" : "Days"}
                      </span>
                      {plan.badge && (
                        <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-600">
                          {plan.badge}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 text-sm font-bold">{plan.name}</h3>
                    <p className="mt-1 font-mono text-xl font-extrabold">
                      PKR {plan.pricePkr.toLocaleString()}/-
                    </p>
                    <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                      {plan.description}
                    </p>
                  </div>
                  <Link
                    href="/pricing"
                    className="mt-3 inline-flex items-center justify-center rounded-lg border border-[var(--brand-primary)]/40 bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-bold text-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-white"
                  >
                    Select Plan
                  </Link>
                </div>
              ))}
            </div>
          </section>

          {/* Author Bio (E-E-A-T) */}
          <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div className="flex items-start gap-3.5">
                <img
                  src="/ia-logo.png"
                  alt="Irfan Aslam — Auto L-Section Studio Author"
                  width={56}
                  height={56}
                  loading="lazy"
                  className="h-14 w-14 shrink-0 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] object-contain p-1"
                />
                <div>
                  <div className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[var(--brand-primary)]">
                    <Award className="h-3.5 w-3.5" />
                    <span>Author &amp; Creator</span>
                  </div>
                  <h2 className="mt-0.5 text-base font-bold">Irfan Aslam</h2>
                  <p className="text-[11px] font-semibold text-[var(--text-muted)]">
                    Irrigation &amp; Civil L-Section Engineering Specialist
                  </p>
                  <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[var(--text-muted)]">
                    Creator of Auto L-Section Studio for Punjab Irrigation &amp; Drainage longitudinal section drafting, Manning&apos;s open-channel hydraulic design, and automated AutoCAD DXF, Excel, and Plotter PDF workflows.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href="https://www.youtube.com/@irfansbe"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-600 hover:text-white"
                >
                  YouTube
                </a>
                <a
                  href="https://www.linkedin.com/in/irfan-aslam-185068249"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-xs font-bold text-sky-600 hover:bg-sky-600 hover:text-white"
                >
                  LinkedIn
                </a>
              </div>
            </div>
          </section>

          {/* Engineering FAQ */}
          <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-[var(--brand-primary)]" />
              <h2 className="text-sm font-bold uppercase tracking-wider">
                Frequently Asked Questions
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {ENGINEERING_FAQS.map((faq) => (
                <div
                  key={faq.question}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5"
                >
                  <h3 className="text-xs font-bold text-[var(--text-primary)]">
                    {faq.question}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Site Footer: Brand Left + Home, About, Contact, Disclaimer, Privacy Policy Right */}
      <SiteFooter />

      {/* Ad Slot 3: Bottom Leaderboard (728x90 Desktop / 320x50 Mobile) */}
      <AdSlot slotId="bottom_banner" />
    </div>
  );
}
