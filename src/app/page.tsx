import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRight,
  Award,
  Calculator,
  CheckCircle2,
  Crown,
  Droplets,
  FileCode,
  FileSpreadsheet,
  HelpCircle,
  Layers,
  LogIn,
  Settings,
  Sparkles,
  Stamp,
  Waves,
} from "lucide-react";
import { PAID_PLANS } from "@/lib/plans";
import {
  buildPageMetadata,
  getAuthorPersonJsonLd,
  getBreadcrumbJsonLd,
  getFaqJsonLd,
  getOrganizationJsonLd,
  getSoftwareApplicationJsonLd,
} from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Auto L-Section Studio — Punjab Canal & Drain CAD + RD Interval Calculator",
  description:
    "Online Civil & Irrigation Engineering software for New & Revised Canal and Drain L-Section CAD drafting, 100/250/500/1000 ft RD Interval Calculation, AI OCR PDF/Image extraction, and AutoCAD DXF, Excel & Plotter PDF export.",
  path: "/",
  keywords: [
    "L-Section CAD software Pakistan",
    "Canal longitudinal section drawing",
    "Drain L-Section software",
    "Barqaab Irrigation L-Section format",
    "Punjab Irrigation Department L-Section",
  ],
});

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
    question:
      "How can engineers activate paid access packages in PKR?",
    answer:
      "Sign in with Gmail or Email, select a 1 Day (Rs. 5,000), 3 Days (Rs. 12,000), or 5 Days (Rs. 20,000) package on the Pricing page, pay via Raast ID or JazzCash, and submit your Transaction ID (TID) for fast admin verification.",
  },
];

const MODULES = [
  {
    title: "Canal L-Section CAD Studio",
    badge: "New & Revised Canals",
    href: "/canal?mode=new",
    secondaryHref: "/canal?mode=revised",
    secondaryLabel: "Revised Canal",
    image: "/images/canal-lsection-light.webp",
    alt: "Canal Longitudinal Section CAD Drafting Illustration with FSL, Bed Level and Lacey's f",
    description:
      "Draft New and Revised Main Canals, Branch Canals & Distributaries with Lacey's 'f', FSL, Bed Slope, Bank Top, and multi-layer AutoCAD .DXF export.",
    accent: "text-sky-600",
    icon: Waves,
  },
  {
    title: "Drain L-Section CAD Studio",
    badge: "Surface & Sub-Drains",
    href: "/drain?mode=new",
    secondaryHref: "/drain?mode=revised",
    secondaryLabel: "Revised Drain",
    image: "/images/drain-lsection-light.webp",
    alt: "Drain L-Section Engineering Blueprint with Culvert, Outfall and NSL Terrain Profile",
    description:
      "Generate Surface & Sub-Drain profiles with Outfall, Culvert & W.C Crossing markers, Manning's velocity, NSL curves, and Last vs Proposed comparisons.",
    accent: "text-emerald-600",
    icon: Droplets,
  },
  {
    title: "RD Interval Calculator & AI OCR",
    badge: "100 / 250 / 500 / 1000 ft",
    href: "/calculator",
    secondaryHref: "/pricing",
    secondaryLabel: "View Packages",
    image: "/images/interval-calc-light.webp",
    alt: "L-Section Station Interval Calculation and AI Vision OCR Table Extractor",
    description:
      "Compute station-by-station Bed Level & FSL with odd-boundary snapping, extract tables from scanned PDF/images via AI OCR, and push straight to CAD.",
    accent: "text-cyan-600",
    icon: Calculator,
  },
  {
    title: "Title Block & Stamps Studio",
    badge: "Punjab & Consultant Seals",
    href: "/stamps",
    secondaryHref: "/dashboard",
    secondaryLabel: "Open Console",
    image: "/images/stamps-config-light.webp",
    alt: "Punjab Irrigation and Consultant Title Block Stamps Configuration Studio",
    description:
      "Configure Government of Punjab, Irrigation Department, NESPAK, BARQAAB or custom logos, Drawn/Checked/Approved credits, fonts, and Drawing Numbers.",
    accent: "text-amber-600",
    icon: Stamp,
  },
  {
    title: "Hydraulic Constants & Formulas",
    badge: "Manning's n & Cloud Sync",
    href: "/settings",
    secondaryHref: "/login",
    secondaryLabel: "Sign In",
    image: "/images/settings-hydraulics-light.webp",
    alt: "Hydraulic Constants Calibration and Manning Open-Channel Flow Formulas",
    description:
      "Calibrate Manning's roughness (n) for Canals and Drains, switch Light/Dark CAD presets, review open-channel formulas, and sync presets to Cloud.",
    accent: "text-indigo-600",
    icon: Settings,
  },
] as const;

export default function HomePage() {
  const schemas = [
    getSoftwareApplicationJsonLd(),
    getOrganizationJsonLd(),
    getAuthorPersonJsonLd(),
    getFaqJsonLd(ENGINEERING_FAQS),
    getBreadcrumbJsonLd([{ name: "Home", path: "/" }]),
  ];

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {schemas.map((schema, idx) => (
        <script
          key={idx}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}

      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <img
              src="/ia-logo.png"
              alt="Auto L-Section Studio official emblem"
              width={38}
              height={38}
              className="h-9 w-9 rounded-lg object-contain"
            />
            <div>
              <span className="block text-sm font-extrabold tracking-tight sm:text-base">
                Auto L-Section Studio
              </span>
              <span className="hidden text-[11px] text-[var(--text-muted)] sm:block">
                Punjab Canal &amp; Drain Engineering Suite
              </span>
            </div>
          </Link>

          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-5 text-xs font-semibold text-[var(--text-muted)] lg:flex"
          >
            <Link href="/canal?mode=new" className="hover:text-[var(--brand-primary)]">
              Canal L-Section
            </Link>
            <Link href="/drain?mode=new" className="hover:text-[var(--brand-primary)]">
              Drain L-Section
            </Link>
            <Link href="/calculator" className="hover:text-[var(--brand-primary)]">
              Interval Calculator
            </Link>
            <Link href="/stamps" className="hover:text-[var(--brand-primary)]">
              Stamps Studio
            </Link>
            <Link href="/pricing" className="hover:text-[var(--brand-primary)]">
              Pricing (PKR)
            </Link>
            <Link href="/settings" className="hover:text-[var(--brand-primary)]">
              Formulas &amp; Settings
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Sign In</span>
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[var(--brand-hover)]"
            >
              <span>Open Studio</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section (SSR, Single H1, Fixed Aspect WebP Image) */}
        <section className="cad-grid-bg border-b border-[var(--border-hairline)]">
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:py-14">
            <div className="space-y-5 lg:col-span-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--brand-primary)]/30 bg-[var(--brand-primary)]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[var(--brand-primary)]">
                <Sparkles className="h-3.5 w-3.5" />
                Punjab Irrigation &amp; Drainage Standard
              </span>

              <h1 className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl lg:text-5xl">
                Automated Canal &amp; Drain L-Section CAD Studio
              </h1>

              <p className="max-w-2xl text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
                Draft contract-ready <strong>New &amp; Revised Canal and Drain Longitudinal Sections</strong>, compute station-by-station <strong>RD Intervals</strong> with AI PDF/Image OCR extraction, customize official Title Block stamps, and export directly to <strong>AutoCAD (.DXF)</strong>, <strong>2-Sheet Excel (.XLSX)</strong>, and <strong>A3 / Plotter PDF</strong>.
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-[var(--brand-hover)]"
                >
                  <span>Launch Engineering Console</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/calculator"
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-3 text-sm font-bold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
                >
                  <Calculator className="h-4 w-4 text-cyan-600" />
                  <span>Open Interval Calculator</span>
                </Link>
                <Link
                  href="/pricing"
                  className="inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm font-bold text-amber-700 hover:bg-amber-500/20"
                >
                  <Crown className="h-4 w-4" />
                  <span>View PKR Plans</span>
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-2 text-xs">
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
                  <FileCode className="mb-1 h-4 w-4 text-emerald-600" />
                  <strong className="block">AutoCAD DXF</strong>
                  <span className="text-[11px] text-[var(--text-muted)]">Multi-layer CAD export</span>
                </div>
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
                  <FileSpreadsheet className="mb-1 h-4 w-4 text-sky-600" />
                  <strong className="block">2-Sheet .XLSX</strong>
                  <span className="text-[11px] text-[var(--text-muted)]">Data + Plotter sheet</span>
                </div>
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3">
                  <Layers className="mb-1 h-4 w-4 text-amber-600" />
                  <strong className="block">A3 &amp; Plotter PDF</strong>
                  <span className="text-[11px] text-[var(--text-muted)]">Continuous or paginated</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-xl">
                <img
                  src="/images/dashboard-banner-light.webp"
                  alt="Auto L-Section Studio Engineering Dashboard showing Canal and Drain longitudinal section profiles"
                  width={1024}
                  height={596}
                  fetchPriority="high"
                  className="aspect-[16/9] h-auto w-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Engineering Modules Showcase (Zero Orphan Pages) */}
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="mb-8 max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-widest text-[var(--brand-primary)]">
              Complete Workflow
            </span>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Every Irrigation &amp; Drainage L-Section Module in One Suite
            </h2>
            <p className="mt-2 text-sm text-[var(--text-muted)]">
              Built for civil engineers, irrigation departments, and consultancy teams working on canal remodeling, surface drains, and feasibility designs.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <article
                  key={mod.title}
                  className="flex flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-sm transition hover:border-[var(--brand-primary)]/50 hover:shadow-md"
                >
                  <div className="aspect-[16/9] w-full overflow-hidden bg-slate-50">
                    <img
                      src={mod.image}
                      alt={mod.alt}
                      width={1024}
                      height={504}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                        <Icon className={`h-4 w-4 ${mod.accent}`} />
                        <span>{mod.badge}</span>
                      </div>
                      <h3 className="mt-2 text-base font-bold text-[var(--text-primary)]">
                        {mod.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
                        {mod.description}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center gap-2">
                      <Link
                        href={mod.href}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-3 py-2 text-xs font-bold text-white hover:bg-[var(--brand-hover)]"
                      >
                        <span>Open Module</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      <Link
                        href={mod.secondaryHref}
                        className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
                      >
                        {mod.secondaryLabel}
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Pricing Section */}
        <section
          id="pricing"
          className="border-y border-[var(--border-hairline)] bg-[var(--bg-surface)] py-12"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-widest text-amber-600">
                  Flexible Access Packages
                </span>
                <h2 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
                  Simple PKR Pricing via Raast ID &amp; JazzCash
                </h2>
              </div>
              <Link
                href="/pricing"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--brand-hover)]"
              >
                <span>Compare &amp; Activate Package</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {PAID_PLANS.map((plan) => (
                <div
                  key={plan.id}
                  className="flex flex-col justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-6"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-[var(--brand-primary)]">
                        {plan.durationDays}{" "}
                        {plan.durationDays === 1 ? "Day" : "Days"} Access
                      </span>
                      {plan.badge && (
                        <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-bold text-amber-700">
                          {plan.badge}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 text-lg font-bold">{plan.name}</h3>
                    <div className="mt-3 flex items-baseline gap-1">
                      <span className="text-xs font-bold text-[var(--text-muted)]">
                        PKR
                      </span>
                      <span className="text-3xl font-extrabold">
                        {plan.pricePkr.toLocaleString()}
                      </span>
                      <span className="text-xs text-[var(--text-muted)]">/-</span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
                      {plan.description}
                    </p>
                  </div>
                  <Link
                    href="/pricing"
                    className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--brand-primary)]/40 bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-bold text-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-white"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Select {plan.name}</span>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Author Bio & E-E-A-T Section */}
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-sm sm:p-8">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div className="flex items-start gap-4">
                <img
                  src="/ia-logo.png"
                  alt="Irfan Aslam — Auto L-Section Studio Author"
                  width={64}
                  height={64}
                  loading="lazy"
                  className="h-16 w-16 shrink-0 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] object-contain p-1.5"
                />
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--brand-primary)]">
                    <Award className="h-4 w-4" />
                    <span>Created &amp; Maintained By</span>
                  </div>
                  <h2 className="mt-1 text-xl font-extrabold">Irfan Aslam</h2>
                  <p className="text-xs font-semibold text-[var(--text-muted)]">
                    Irrigation &amp; Civil L-Section Engineering Specialist
                  </p>
                  <p className="mt-2 max-w-2xl text-xs leading-relaxed text-[var(--text-muted)] sm:text-sm">
                    Dedicated to automating longitudinal section drafting, Manning&apos;s open-channel hydraulic calculations, and Punjab Irrigation &amp; Drainage CAD deliverables so engineers and consultants can turn field data into accurate DXF, Excel, and Plotter PDF sheets in minutes.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href="https://www.youtube.com/@irfansbe"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-600 hover:text-white"
                >
                  YouTube
                </a>
                <a
                  href="https://www.linkedin.com/in/irfan-aslam-185068249"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs font-bold text-sky-700 hover:bg-sky-600 hover:text-white"
                >
                  LinkedIn
                </a>
                <a
                  href="https://www.facebook.com/irfanch550/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-600 hover:text-white"
                >
                  Facebook
                </a>
                <a
                  href="https://www.instagram.com/irfanch624/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl border border-pink-500/30 bg-pink-500/10 px-3 py-2 text-xs font-bold text-pink-700 hover:bg-pink-600 hover:text-white"
                >
                  Instagram
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Engineering FAQ Section */}
        <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6">
          <div className="mb-6 flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-[var(--brand-primary)]" />
            <h2 className="text-2xl font-extrabold tracking-tight">
              Frequently Asked Questions
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {ENGINEERING_FAQS.map((faq) => (
              <div
                key={faq.question}
                className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
              >
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  {faq.question}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Complete Footer Linking Every Public Page */}
      <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] py-8 text-xs text-[var(--text-muted)]">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-center">
          <div>
            <strong className="text-sm text-[var(--text-primary)]">
              Auto L-Section Studio
            </strong>
            <p className="mt-1">
              Punjab Canal &amp; Drain L-Section CAD, Interval Calculation &amp; AI OCR Suite.
            </p>
          </div>
          <nav
            aria-label="Footer Navigation"
            className="flex flex-wrap gap-x-5 gap-y-2 font-semibold"
          >
            <Link href="/" className="hover:text-[var(--brand-primary)]">
              Home
            </Link>
            <Link href="/dashboard" className="hover:text-[var(--brand-primary)]">
              Dashboard
            </Link>
            <Link href="/canal?mode=new" className="hover:text-[var(--brand-primary)]">
              New Canal
            </Link>
            <Link href="/canal?mode=revised" className="hover:text-[var(--brand-primary)]">
              Revised Canal
            </Link>
            <Link href="/drain?mode=new" className="hover:text-[var(--brand-primary)]">
              New Drain
            </Link>
            <Link href="/drain?mode=revised" className="hover:text-[var(--brand-primary)]">
              Revised Drain
            </Link>
            <Link href="/calculator" className="hover:text-[var(--brand-primary)]">
              Interval Calculator
            </Link>
            <Link href="/stamps" className="hover:text-[var(--brand-primary)]">
              Stamps Studio
            </Link>
            <Link href="/settings" className="hover:text-[var(--brand-primary)]">
              Settings &amp; Formulas
            </Link>
            <Link href="/pricing" className="hover:text-[var(--brand-primary)]">
              Pricing
            </Link>
            <Link href="/login" className="hover:text-[var(--brand-primary)]">
              Sign In
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
