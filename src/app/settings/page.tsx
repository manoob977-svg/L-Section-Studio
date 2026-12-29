"use client";

import React, { Suspense, useEffect, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Loader2,
  Moon,
  Palette,
  Play,
  RefreshCw,
  RotateCcw,
  Sliders,
  Sun,
  Table2,
} from "lucide-react";
import { EngineeringShell, useAccessStatus } from "@/components/EngineeringShell";
import { PageHeaderBanner } from "@/components/PageHeaderBanner";
import {
  getStoredCadTheme,
  getStoredLaceyF,
  getStoredManningN,
  getStoredUiTheme,
  setStoredCadTheme,
  setStoredLaceyF,
  setStoredManningN,
  setStoredUiTheme,
} from "@/lib/storage";
import { isSupabaseConfigured } from "@/lib/supabase/client";

function SettingsContent() {
  const { accessStatus } = useAccessStatus();
  const [manningCanal, setManningCanal] = useState(0.022);
  const [laceyCanal, setLaceyCanal] = useState(1.0);
  const [manningDrain, setManningDrain] = useState(0.03);
  const [uiTheme, setUiTheme] = useState<"light" | "dark">("light");
  const [cadTheme, setCadTheme] = useState<"light" | "dark">("light");
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const supabaseReady = isSupabaseConfigured();

  useEffect(() => {
    setManningCanal(getStoredManningN("canal"));
    setLaceyCanal(getStoredLaceyF());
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

  const handleResetDefaults = () => {
    setManningCanal(0.022);
    setLaceyCanal(1.0);
    setManningDrain(0.03);
    setUiTheme("light");
    setCadTheme("light");
    setStoredManningN("canal", 0.022);
    setStoredLaceyF(1.0);
    setStoredManningN("drain", 0.03);
    setStoredUiTheme("light");
    setStoredCadTheme("light");
    showToast("Hydraulic constants & themes reset to defaults.");
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-5 p-4 sm:p-5">
      <PageHeaderBanner
        badge="ENGINEERING REFERENCE • SETTINGS & FORMULAS"
        title="Canal & Drain Hydraulic Formulas and Engineering Settings"
        subtitle="Set default Manning's roughness coefficient (n) and Lacey's silt factor (f) for canal and drain L-sections, choose Light/Dark CAD themes, and review open-channel hydraulic equations."
        imageSrc="/images/settings-hydraulics.webp"
        imageAlt="Hydraulic Engineering Settings and Manning's Equations"
        rightMediaOverlay={
          <button
            type="button"
            onClick={() =>
              showToast(
                "Tutorial video link will be added soon — YouTube channel: @irfansbe"
              )
            }
            title="Watch 2-Min Tutorial — Canal Cross-Section & Formulas Overview"
            aria-label="Watch 2-Min Tutorial"
            className="group/yt flex flex-col items-center justify-center gap-1 rounded-xl p-2 transition duration-200 hover:scale-105 focus:outline-none"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-900/75 text-white shadow-lg ring-1 ring-white/25 backdrop-blur-xs transition group-hover/yt:bg-slate-900/90">
              <Play className="ml-0.5 h-4 w-4 fill-current" />
            </span>
            <span className="rounded-md bg-slate-950/70 px-2 py-0.5 text-[10px] font-semibold tracking-tight text-white shadow-xs backdrop-blur-xs">
              Watch 2-Min Tutorial
            </span>
          </button>
        }
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "L-Section Software", href: "/dashboard" },
          { label: "Hydraulic Formulas & Settings", href: "/settings" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSyncCloud}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--brand-hover)] disabled:opacity-60"
            >
              {syncing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              Save &amp; Sync Settings
            </button>
            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Defaults
            </button>
          </div>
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
              Default Canal &amp; Drain Hydraulic Constants
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                Canal Default Manning&apos;s (n)
              </label>
              <input
                type="number"
                step="0.001"
                min="0.005"
                value={manningCanal}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0.022;
                  setManningCanal(val);
                  setStoredManningN("canal", val);
                }}
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 font-mono text-sm text-[var(--text-primary)] outline-none focus:border-sky-500"
              />
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                Standard earthen/lined canal: 0.022
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                Default Canal Lacey&apos;s Silt Factor (f)
              </label>
              <input
                type="number"
                step="0.05"
                min="0.1"
                value={laceyCanal}
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 1.0;
                  setLaceyCanal(val);
                  setStoredLaceyF(val);
                }}
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 font-mono text-sm text-[var(--text-primary)] outline-none focus:border-sky-500"
              />
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                Used in New &amp; Revised Canal L-Section; default: 1.0
              </p>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                Drain Default Manning&apos;s (n)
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

          <div className="mt-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3 text-xs text-[var(--text-muted)]">
            <span className="font-bold text-[var(--text-primary)]">
              Revised &amp; Remodeling Comparison Mode:
            </span>{" "}
            Sanctioned (Last) vs. Proposed dual-band profiles use the same configured{" "}
            <code className="font-mono">Manning&apos;s n = {manningCanal.toFixed(3)}</code>{" "}
            and <code className="font-mono">Lacey&apos;s f = {laceyCanal.toFixed(1)}</code>{" "}
            alongside dual-profile velocity and freeboard comparison across Excel, PDF, and AutoCAD DXF outputs.
          </div>
        </div>

        {/* Themes & Appearance */}
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="mb-4 flex items-center gap-2">
            <Palette className="h-4 w-4 text-sky-500" />
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Workspace &amp; CAD Drawing Theme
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
                      ? "border-[var(--brand-primary)] bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]"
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
                      ? "border-[var(--brand-primary)] bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]"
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

      {/* Standard Manning's n Roughness Values (Reference Guide) */}
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
        <div className="mb-3 flex items-center gap-2">
          <Table2 className="h-4 w-4 text-emerald-500" />
          <h2 className="text-sm font-bold text-[var(--text-primary)]">
            Standard Manning&apos;s n Roughness Values (Reference Guide)
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] text-[var(--text-muted)]">
                <th className="py-2.5 pr-4 font-semibold">Channel Type</th>
                <th className="py-2.5 pr-4 font-semibold">Manning&apos;s n Range</th>
                <th className="py-2.5 font-semibold">Typical Description / Application</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)] text-[var(--text-primary)]">
              <tr>
                <td className="py-2.5 pr-4 font-medium">Concrete-Lined Canal</td>
                <td className="py-2.5 pr-4 font-mono">0.014 – 0.016</td>
                <td className="py-2.5 text-[var(--text-muted)]">Smooth lined channels</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium">Unlined Earthen Canal</td>
                <td className="py-2.5 pr-4 font-mono">0.022 – 0.025</td>
                <td className="py-2.5 text-[var(--text-muted)]">Standard alluvial irrigation canals</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium">Surface / Sub-Drain</td>
                <td className="py-2.5 pr-4 font-mono">0.025 – 0.035</td>
                <td className="py-2.5 text-[var(--text-muted)]">Earthen drains with light vegetation</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Open-Channel Hydraulic Formulas Used in This Software */}
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
        <div className="mb-4 flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[var(--brand-primary)]" />
          <h2 className="text-sm font-bold text-[var(--text-primary)]">
            Open-Channel Hydraulic Formulas Used in This Software
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 text-xs md:grid-cols-2">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4">
            <h3 className="font-bold text-[var(--text-primary)]">
              1. Bed Level &amp; FSL Equations
            </h3>
            <div className="mt-2 space-y-1 text-[var(--text-muted)]">
              <p>Canal: − descending downstream</p>
              <p>Drain: + ascending upstream</p>
            </div>
            <p className="mt-2 font-mono text-[11px] font-semibold text-[var(--text-primary)]">
              FSL = BedLevel + FSD
            </p>
            <p className="mt-1 font-mono text-[11px] text-[var(--text-primary)]">
              BedLevel[i] = BedLevel[i-1] − (RD[i] − RD[i-1]) × Slope
            </p>
            <p className="mt-2 leading-relaxed text-[var(--text-muted)]">
              In the Interval Calculator, Punjab 1000-ft descending convention is used:{" "}
              <code className="font-mono">
                BedLevel(RD) = StartBL - ((RD - FromRD) / 1000) × SlopePer1000ft
              </code>
              .
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4">
            <h3 className="font-bold text-[var(--text-primary)]">
              2. Manning&apos;s Open-Channel Velocity
            </h3>
            <p className="mt-2 font-mono text-[11px] font-semibold text-[var(--brand-primary)]">
              V = (1.486 / n) × R^(2/3) × S^(1/2)
            </p>
            <span className="mt-2 inline-block rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--text-muted)]">
              FPS units: ft, cfs
            </span>
            <p className="mt-2 font-mono text-[11px] text-[var(--text-primary)]">
              A = (b + z·d)·d, &nbsp; P = b + 2d√(1 + z²), &nbsp; R = A / P
            </p>
            <p className="mt-2 leading-relaxed text-[var(--text-muted)]">
              Automatically computed per station on the CAD L-Section matrix using your configured Manning&apos;s roughness{" "}
              <code className="font-mono">n</code>.
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4">
            <h3 className="font-bold text-[var(--text-primary)]">
              3. Lacey&apos;s Silt Factor (f)
            </h3>
            <p className="mt-2 text-[var(--text-muted)]">
              Used for regime slope, velocity &amp; wetted perimeter in alluvial canals
            </p>
            <p className="mt-2 font-mono text-[11px] font-semibold text-[var(--text-primary)]">
              f = 1.76 × √d_mm, &nbsp; V = (Q·f² / 140)^(1/6)
            </p>
            <p className="mt-2 leading-relaxed text-[var(--text-muted)]">
              Regime perimeter <code className="font-mono">P = 2.67 × √Q</code>, hydraulic radius{" "}
              <code className="font-mono">R = 5/2 (V² / f)</code>
            </p>
            <p className="mt-2 leading-relaxed text-[var(--text-muted)]">
              Provides stable non-silting, non-scouring alluvial channel parameters.
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4">
            <h3 className="font-bold text-[var(--text-primary)]">
              4. Odd-Boundary Snapping &amp; CAD DXF
            </h3>
            <p className="mt-2 font-medium text-[var(--text-primary)]">
              Multi-sheet pagination every 10,000 ft with multi-layer AutoCAD .DXF export
            </p>
            <p className="mt-2 leading-relaxed text-[var(--text-muted)]">
              Odd reach transitions (e.g., 11+400 or 13+884) are preserved in red-bold and snapped to the next clean interval multiple (11+500, 14+000).
            </p>
            <p className="mt-2 leading-relaxed text-[var(--text-muted)]">
              CAD sheets paginate every 10,000 ft and export multi-layer AutoCAD{" "}
              <code className="font-mono">.DXF</code> files.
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
