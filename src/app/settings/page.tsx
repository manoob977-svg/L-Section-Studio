"use client";

import React, { Suspense, useEffect, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Cloud,
  Database,
  Loader2,
  Moon,
  Palette,
  Sliders,
  Sun,
} from "lucide-react";
import { EngineeringShell, useAccessStatus } from "@/components/EngineeringShell";
import { PageHeaderBanner } from "@/components/PageHeaderBanner";
import {
  getStoredCadTheme,
  getStoredManningN,
  getStoredUiTheme,
  setStoredCadTheme,
  setStoredManningN,
  setStoredUiTheme,
} from "@/lib/storage";
import { isSupabaseConfigured } from "@/lib/supabase/client";

function SettingsContent() {
  const { accessStatus } = useAccessStatus();
  const [manningCanal, setManningCanal] = useState(0.02);
  const [manningDrain, setManningDrain] = useState(0.03);
  const [uiTheme, setUiTheme] = useState<"light" | "dark">("light");
  const [cadTheme, setCadTheme] = useState<"light" | "dark">("light");
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const supabaseReady = isSupabaseConfigured();

  useEffect(() => {
    setManningCanal(getStoredManningN("canal"));
    setManningDrain(getStoredManningN("drain"));
    setUiTheme(getStoredUiTheme());
    setCadTheme(getStoredCadTheme());
    if (!supabaseReady || !accessStatus.authenticated) return;
    fetch("/api/settings", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const s = data?.settings;
        if (!s) return;
        if (typeof s.manning_n_canal === "number" && s.manning_n_canal > 0) {
          setManningCanal(s.manning_n_canal);
          setStoredManningN("canal", s.manning_n_canal);
        }
        if (typeof s.manning_n_drain === "number" && s.manning_n_drain > 0) {
          setManningDrain(s.manning_n_drain);
          setStoredManningN("drain", s.manning_n_drain);
        }
        if (s.cad_theme === "light" || s.cad_theme === "dark") {
          setCadTheme(s.cad_theme);
          setStoredCadTheme(s.cad_theme);
        }
      })
      .catch(() => {});
  }, [supabaseReady, accessStatus.authenticated]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? null : p)), 3500);
  };

  const handleUiThemeChange = (t: "light" | "dark") => {
    setUiTheme(t);
    setStoredUiTheme(t);
    showToast(`App UI theme switched to ${t} mode.`);
  };

  const handleCadThemeChange = (t: "light" | "dark") => {
    setCadTheme(t);
    setStoredCadTheme(t);
    showToast(`CAD Drawing Sheet preset set to ${t} mode.`);
  };

  const handleSyncCloud = async () => {
    if (!supabaseReady) {
      showToast("Saved locally! Configure Supabase keys to sync to Cloud.");
      return;
    }
    if (!accessStatus.authenticated) {
      showToast("Saved locally! Sign in with Gmail to sync settings to Cloud.");
      return;
    }
    setSyncing(true);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          manning_n_canal: manningCanal,
          manning_n_drain: manningDrain,
          cad_theme: cadTheme,
          ui_theme: uiTheme,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Sync failed");
      }
      showToast("Hydraulic settings & themes synced to Supabase!");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Sync failed.");
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-5 p-4 sm:p-5">
      <PageHeaderBanner
        badge="SETTINGS, HYDRAULICS & FORMULAS"
        title="Hydraulic Constants, CAD Calibration & Engineering Reference"
        subtitle="Configure Manning's roughness coefficient (n), Light/Dark UI and CAD sheet themes, verify Supabase & Vercel cloud integration, and review Punjab Irrigation hydraulic equations."
        imageSrc="/images/settings-hydraulics.webp"
        imageAlt="Hydraulic Engineering Settings and Manning's Equations"
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "Dashboard", href: "/dashboard" },
          { label: "Settings & Formulas", href: "/settings" },
        ]}
        actions={
          <button
            type="button"
            onClick={handleSyncCloud}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--brand-hover)] disabled:opacity-60"
          >
            {syncing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Cloud className="h-3.5 w-3.5" />
            )}
            Save &amp; Sync Settings
          </button>
        }
      />

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-[var(--ok-bg)] px-4 py-2.5 text-xs font-semibold text-[var(--ok-fg)]">
          <CheckCircle2 className="h-4 w-4" />
          <span>{toast}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Hydraulic Constants */}
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="mb-4 flex items-center gap-2">
            <Sliders className="h-4 w-4 text-[var(--brand-primary)]" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Hydraulic &amp; Geometry Constants
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                Canal Default Manning&apos;s Roughness (n)
              </label>
              <input
                type="number"
                step="0.001"
                min="0.005"
                value={manningCanal}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0.02;
                  setManningCanal(val);
                  setStoredManningN("canal", val);
                }}
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 font-mono text-sm text-[var(--text-primary)] outline-none focus:border-sky-500"
              />
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                Typical lined/earthen canal: 0.018 – 0.022
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                Drain Default Manning&apos;s Roughness (n)
              </label>
              <input
                type="number"
                step="0.001"
                min="0.005"
                value={manningDrain}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0.03;
                  setManningDrain(val);
                  setStoredManningN("drain", val);
                }}
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 font-mono text-sm text-[var(--text-primary)] outline-none focus:border-sky-500"
              />
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                Typical surface drain: 0.025 – 0.035
              </p>
            </div>
          </div>
        </div>

        {/* Themes & Appearance */}
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="mb-4 flex items-center gap-2">
            <Palette className="h-4 w-4 text-sky-500" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Application &amp; CAD Sheet Theme Presets
            </h2>
          </div>

          <div className="space-y-4">
            <div>
              <span className="mb-2 block text-xs font-semibold text-[var(--text-muted)]">
                Console Interface Mode
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleUiThemeChange("light")}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    uiTheme === "light"
                      ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white"
                      : "border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                  }`}
                >
                  <Sun className="h-4 w-4" />
                  Light Engineering UI
                </button>
                <button
                  type="button"
                  onClick={() => handleUiThemeChange("dark")}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    uiTheme === "dark"
                      ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white"
                      : "border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                  }`}
                >
                  <Moon className="h-4 w-4" />
                  Dark Engineering UI
                </button>
              </div>
            </div>

            <div>
              <span className="mb-2 block text-xs font-semibold text-[var(--text-muted)]">
                Default CAD Drawing Sheet Canvas
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleCadThemeChange("light")}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    cadTheme === "light"
                      ? "border-sky-500 bg-sky-600 text-white"
                      : "border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                  }`}
                >
                  CAD Light (White Paper)
                </button>
                <button
                  type="button"
                  onClick={() => handleCadThemeChange("dark")}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    cadTheme === "dark"
                      ? "border-sky-500 bg-sky-600 text-white"
                      : "border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                  }`}
                >
                  CAD Dark (Navy Blueprint)
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Supabase & Vercel Deployment Readiness Card */}
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-emerald-500" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Supabase Database &amp; Vercel Deployment Readiness
            </h2>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
              supabaseReady
                ? "bg-[var(--ok-bg)] text-[var(--ok-fg)]"
                : "bg-[var(--warn-bg)] text-[var(--warn-fg)]"
            }`}
          >
            {supabaseReady ? "Supabase Configured" : "Using Local Mode"}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 text-xs text-[var(--text-muted)] md:grid-cols-2">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5 space-y-1.5">
            <p className="font-bold text-[var(--text-primary)]">
              1. Supabase SQL &amp; Gmail OAuth Setup
            </p>
            <p>
              Run <code>supabase/migrations/001_unified_l_section_schema.sql</code> in your Supabase SQL Editor. Enable <strong>Google</strong> in Supabase Authentication → Providers to activate one-click Gmail Sign-In.
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5 space-y-1.5">
            <p className="font-bold text-[var(--text-primary)]">
              2. Vercel Environment Variables
            </p>
            <p>
              Add <code>NEXT_PUBLIC_SUPABASE_URL</code>,{" "}
              <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, and optionally{" "}
              <code>GEMINI_API_KEY</code> (for PDF/Image AI OCR) in Vercel Project Settings → Environment Variables.
            </p>
          </div>
        </div>
      </div>

      {/* Hydraulics Formulas & Engineering Instructions */}
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
        <div className="mb-4 flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-amber-500" />
          <h2 className="text-sm font-bold text-[var(--text-primary)]">
            Engineering Instructions &amp; Hydraulics Formulas
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 text-xs">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4">
            <h3 className="font-bold text-[var(--brand-primary)]">
              1. Bed Level &amp; FSL Equations
            </h3>
            <p className="mt-2 font-mono text-[11px] text-sky-400">
              BedLevel[i] = BedLevel[i-1] + (RD[i] - RD[i-1]) × Slope
            </p>
            <p className="mt-1.5 font-mono text-[11px] text-sky-400">
              FSL[i] = BedLevel[i] + FSD[i]
            </p>
            <p className="mt-2 text-[var(--text-muted)]">
              In the Interval Calculator, Punjab 1000-ft descending convention is used:{" "}
              <code>BedLevel(RD) = StartBL - ((RD - FromRD) / 1000) × SlopePer1000ft</code>.
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4">
            <h3 className="font-bold text-[var(--brand-primary)]">
              2. Manning&apos;s Open-Channel Velocity
            </h3>
            <p className="mt-2 font-mono text-[11px] text-sky-400">
              V = (1.486 / n) × R^(2/3) × S^(1/2)
            </p>
            <p className="mt-1.5 font-mono text-[11px] text-[var(--text-muted)]">
              A = (b + z·d)·d, &nbsp; P = b + 2d√(1 + z²), &nbsp; R = A / P
            </p>
            <p className="mt-2 text-[var(--text-muted)]">
              Automatically computed per station on the CAD L-Section matrix using your configured Manning&apos;s roughness <code>n</code>.
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4">
            <h3 className="font-bold text-[var(--brand-primary)]">
              3. Odd-Boundary Snapping &amp; CAD DXF
            </h3>
            <p className="mt-2 text-[var(--text-muted)]">
              Odd reach transitions (e.g., 11+400 or 13+884) are preserved in red-bold and snapped to the next clean interval multiple (11+500, 14+000). CAD sheets paginate every 10,000 ft and export multi-layer AutoCAD <code>.DXF</code> files.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading Settings...</div>}>
      <EngineeringShell allowPublicView>
        <SettingsContent />
      </EngineeringShell>
    </Suspense>
  );
}
