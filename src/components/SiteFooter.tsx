import React from "react";
import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 text-xs text-[var(--text-muted)]">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="font-semibold text-[var(--text-primary)]">
          Auto L-Section Studio — Punjab Irrigation &amp; Drainage Suite
        </span>
        <span className="hidden text-[11px] opacity-70 sm:inline">
          © {new Date().getFullYear()} Irfan Aslam
        </span>
      </div>

      <nav
        aria-label="Footer Navigation"
        className="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-semibold"
      >
        <Link href="/" className="hover:text-[var(--brand-primary)]">
          Home
        </Link>
        <Link href="/about" className="hover:text-[var(--brand-primary)]">
          About
        </Link>
        <Link href="/contact" className="hover:text-[var(--brand-primary)]">
          Contact
        </Link>
        <Link href="/disclaimer" className="hover:text-[var(--brand-primary)]">
          Disclaimer
        </Link>
        <Link
          href="/privacy-policy"
          className="hover:text-[var(--brand-primary)]"
        >
          Privacy Policy
        </Link>
      </nav>
    </footer>
  );
}
