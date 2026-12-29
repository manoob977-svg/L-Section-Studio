import React from "react";
import Link from "next/link";
import { ArrowLeft, Calculator, Home, Layers, LogIn } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Page Not Found (404)",
  description:
    "The requested page could not be found. Return to Auto L-Section Studio homepage, Interval Calculator, Canal & Drain CAD Studio, or Pricing.",
  robots: { index: false, follow: true },
};

export default function NotFoundPage() {
  return (
    <main className="cad-grid-bg flex min-h-screen flex-col items-center justify-center bg-[var(--bg-canvas)] px-4 py-12 text-[var(--text-primary)]">
      <div className="w-full max-w-xl rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center shadow-xl">
        <span className="inline-flex items-center rounded-full border border-amber-500/40 bg-amber-500/10 px-3 py-1 font-mono text-xs font-bold text-amber-500">
          HTTP 404 • PAGE NOT FOUND
        </span>

        <h1 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl">
          Engineering Page Not Found
        </h1>
        <p className="mt-2 text-sm text-[var(--text-muted)]">
          The URL you visited does not exist or may have moved. Use the quick links below to navigate back to Auto L-Section Studio.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 py-2.5 text-xs font-bold text-white hover:bg-[var(--brand-hover)]"
          >
            <Home className="h-4 w-4" />
            Go to Homepage
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-2.5 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
          >
            <Layers className="h-4 w-4 text-sky-500" />
            Canal L-Section Software
          </Link>
          <Link
            href="/calculator"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-2.5 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
          >
            <Calculator className="h-4 w-4 text-cyan-500" />
            Interval Calculator
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-2.5 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
          >
            <LogIn className="h-4 w-4 text-emerald-500" />
            Engineer Sign In
          </Link>
        </div>

        <div className="mt-6 border-t border-[var(--border-hairline)] pt-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--brand-primary)] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Auto L-Section Studio Home
          </Link>
        </div>
      </div>
    </main>
  );
}
