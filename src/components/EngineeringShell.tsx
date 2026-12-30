"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Calculator,
  ChevronDown,
  Crown,
  Droplets,
  LayoutDashboard,
  Lock,
  LogIn,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldCheck,
  Stamp,
  Sun,
  Waves,
  X,
} from "lucide-react";
import { DEFAULT_PAYMENT_CONFIG, formatRemainingTime } from "@/lib/plans";
import {
  getStoredUiTheme,
  setStoredUiTheme,
  signOutEverywhere,
} from "@/lib/storage";
import type { AccessStatusResponse } from "@/types/l-section";
import { AdSlot } from "./AdSlot";
import { SubscriptionPaywall } from "./SubscriptionPaywall";

const AccessContext = createContext<{
  accessStatus: AccessStatusResponse;
  refreshAccessStatus: () => Promise<void>;
}>({
  accessStatus: {
    authenticated: false,
    isAdmin: false,
    hasActiveAccess: false,
    userEmail: null,
    userName: null,
    subscription: null,
    latestRequest: null,
    paymentConfig: DEFAULT_PAYMENT_CONFIG,
  },
  refreshAccessStatus: async () => {},
});

export function useAccessStatus() {
  return useContext(AccessContext);
}

interface EngineeringShellProps {
  children: React.ReactNode;
  requirePaidPlan?: boolean;
  featureLabel?: string;
  allowPublicView?: boolean;
}

export function EngineeringShell({
  children,
  requirePaidPlan = false,
  featureLabel,
  allowPublicView = false,
}: EngineeringShellProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const currentMode = searchParams.get("mode");

  const [accessStatus, setAccessStatus] = useState<AccessStatusResponse>({
    authenticated: false,
    isAdmin: false,
    hasActiveAccess: false,
    userEmail: null,
    userName: null,
    subscription: null,
    latestRequest: null,
    paymentConfig: DEFAULT_PAYMENT_CONFIG,
  });
  const [authChecked, setAuthChecked] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [canalOpen, setCanalOpen] = useState(true);
  const [drainOpen, setDrainOpen] = useState(true);

  const ACCESS_CACHE_KEY = "als_access_cache_v1";
  const SIDEBAR_PREF_KEY = "als_sidebar_open_v1";

  const refreshAccessStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/access-status", { cache: "no-store" });
      if (!res.ok) {
        try {
          sessionStorage.removeItem(ACCESS_CACHE_KEY);
        } catch {}
        if (allowPublicView) {
          setAuthChecked(true);
        } else {
          router.replace("/login");
        }
        return;
      }
      const data = (await res.json()) as AccessStatusResponse;
      if (!data.authenticated) {
        try {
          sessionStorage.removeItem(ACCESS_CACHE_KEY);
        } catch {}
        if (allowPublicView) {
          setAccessStatus(data);
          setAuthChecked(true);
        } else {
          router.replace("/login");
        }
        return;
      }
      try {
        sessionStorage.setItem(
          ACCESS_CACHE_KEY,
          JSON.stringify({ ts: Date.now(), data })
        );
      } catch {}
      setAccessStatus(data);
      setAuthChecked(true);
    } catch {
      if (allowPublicView) {
        setAuthChecked(true);
      } else {
        router.replace("/login");
      }
    }
  }, [router, allowPublicView]);

  useEffect(() => {
    setTheme(getStoredUiTheme());
    try {
      const savedSidebar = sessionStorage.getItem(SIDEBAR_PREF_KEY);
      if (savedSidebar === "0") setDesktopSidebarOpen(false);
    } catch {}
    // Instant hydration from sessionStorage so page clicks open with 0ms wait
    try {
      const raw = sessionStorage.getItem(ACCESS_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          ts?: number;
          data?: AccessStatusResponse;
        };
        if (
          parsed?.data?.authenticated &&
          parsed.ts &&
          Date.now() - parsed.ts < 90_000
        ) {
          setAccessStatus(parsed.data);
          setAuthChecked(true);
        }
      }
    } catch {}
    refreshAccessStatus();
    const syncTheme = () => setTheme(getStoredUiTheme());
    window.addEventListener("als-theme-change", syncTheme);
    return () => window.removeEventListener("als-theme-change", syncTheme);
  }, [refreshAccessStatus]);

  // Trigger Gmail sign-in activity audit in the background 6.5s after login so pages open instantly
  useEffect(() => {
    if (!accessStatus.authenticated) return;
    const AUDIT_TS_KEY = "als_signin_audit_ts_v1";
    try {
      const lastTs = Number(sessionStorage.getItem(AUDIT_TS_KEY) || "0");
      if (lastTs && Date.now() - lastTs < 30 * 60 * 1000) {
        return;
      }
    } catch {}

    const timer = window.setTimeout(() => {
      try {
        sessionStorage.setItem(AUDIT_TS_KEY, String(Date.now()));
      } catch {}
      fetch("/api/audit/signin", { method: "POST" }).catch(() => {});
    }, 6500);

    return () => window.clearTimeout(timer);
  }, [accessStatus.authenticated]);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    setStoredUiTheme(next);
  };

  const handleLogout = async () => {
    try {
      sessionStorage.removeItem(ACCESS_CACHE_KEY);
      sessionStorage.removeItem("als_signin_audit_ts_v1");
    } catch {}
    await signOutEverywhere();
    router.replace("/login");
  };

  const toggleDesktopSidebar = () => {
    setDesktopSidebarOpen((prev) => {
      const next = !prev;
      try {
        sessionStorage.setItem(SIDEBAR_PREF_KEY, next ? "1" : "0");
      } catch {}
      return next;
    });
  };

  if (!authChecked && !allowPublicView) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        <div className="flex flex-col items-center gap-3">
          <img
            src="/ia-logo.png"
            alt="Auto L-Section Studio"
            className="h-12 w-12 animate-pulse object-contain"
          />
          <p className="text-sm font-medium text-[var(--text-muted)]">
            Verifying Session &amp; License Status...
          </p>
        </div>
      </div>
    );
  }

  const navLinkClass = (active: boolean) =>
    `flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
      active
        ? "bg-[var(--brand-primary)] text-white shadow-sm"
        : "text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]"
    }`;

  const subLinkClass = (active: boolean) =>
    `flex items-center justify-between rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
      active
        ? "bg-[var(--brand-primary)]/15 text-[var(--brand-primary)] font-semibold border border-[var(--brand-primary)]/30"
        : "text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]"
    }`;

  const locked = !accessStatus.hasActiveAccess;

  const sidebarContent = (
    <div className="flex flex-col gap-4 p-3">
      <div className="space-y-1.5">
        <div className="px-2 pb-2 text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
          Engineering Modules
        </div>

        <Link
          href={accessStatus.authenticated ? "/dashboard" : "/"}
          onClick={() => setMobileNavOpen(false)}
          className={navLinkClass(
            pathname === "/dashboard" || pathname === "/"
          )}
        >
          <span className="flex items-center gap-2.5">
            <LayoutDashboard className="h-4 w-4 shrink-0" />
            <span>L-Section Software</span>
          </span>
        </Link>

        {/* Canal Group */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setCanalOpen((p) => !p)}
            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
          >
            <span className="flex items-center gap-2.5">
              <Waves className="h-4 w-4 text-sky-500" />
              <span>Canal L-Section</span>
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${
                canalOpen ? "rotate-180" : ""
              }`}
            />
          </button>
          {canalOpen && (
            <div className="mt-1 space-y-1 pl-4">
              <Link
                href="/canal?mode=new"
                onClick={() => setMobileNavOpen(false)}
                className={subLinkClass(
                  pathname === "/canal-l-section-software" ||
                    (pathname === "/canal" && currentMode !== "revised")
                )}
              >
                <span className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  <span>New Canal L-Section</span>
                </span>
                {locked && <Lock className="h-3 w-3 text-amber-500" />}
              </Link>
              <Link
                href="/canal?mode=revised"
                onClick={() => setMobileNavOpen(false)}
                className={subLinkClass(
                  pathname === "/revised-canal-l-section" ||
                    (pathname === "/canal" && currentMode === "revised")
                )}
              >
                <span className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                  <span>Revised Canal L-Section</span>
                </span>
                {locked && <Lock className="h-3 w-3 text-amber-500" />}
              </Link>
            </div>
          )}
        </div>

        {/* Drain Group */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setDrainOpen((p) => !p)}
            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
          >
            <span className="flex items-center gap-2.5">
              <Droplets className="h-4 w-4 text-teal-500" />
              <span>Drain L-Section</span>
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${
                drainOpen ? "rotate-180" : ""
              }`}
            />
          </button>
          {drainOpen && (
            <div className="mt-1 space-y-1 pl-4">
              <Link
                href="/drain?mode=new"
                onClick={() => setMobileNavOpen(false)}
                className={subLinkClass(
                  pathname === "/drain-l-section-software" ||
                    (pathname === "/drain" && currentMode !== "revised")
                )}
              >
                <span className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  <span>New Drain L-Section</span>
                </span>
                {locked && <Lock className="h-3 w-3 text-amber-500" />}
              </Link>
              <Link
                href="/drain?mode=revised"
                onClick={() => setMobileNavOpen(false)}
                className={subLinkClass(
                  pathname === "/revised-drain-l-section" ||
                    (pathname === "/drain" && currentMode === "revised")
                )}
              >
                <span className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                  <span>Revised Drain L-Section</span>
                </span>
                {locked && <Lock className="h-3 w-3 text-amber-500" />}
              </Link>
            </div>
          )}
        </div>

        <Link
          href="/calculator"
          onClick={() => setMobileNavOpen(false)}
          className={navLinkClass(pathname === "/calculator")}
        >
          <span className="flex items-center gap-2.5">
            <Calculator className="h-4 w-4" />
            <span>Interval Calculation</span>
          </span>
        </Link>

        <Link
          href="/stamps"
          onClick={() => setMobileNavOpen(false)}
          className={navLinkClass(pathname === "/stamps")}
        >
          <span className="flex items-center gap-2.5">
            <Stamp className="h-4 w-4" />
            <span>Stamps &amp; Title Block</span>
          </span>
        </Link>

        <Link
          href="/pricing"
          onClick={() => setMobileNavOpen(false)}
          className={navLinkClass(pathname === "/pricing")}
        >
          <span className="flex items-center gap-2.5">
            <Crown className="h-4 w-4 text-amber-400" />
            <span>Paid Plans (PKR)</span>
          </span>
        </Link>

        <Link
          href="/settings"
          onClick={() => setMobileNavOpen(false)}
          className={navLinkClass(pathname === "/settings")}
        >
          <span className="flex items-center gap-2.5">
            <Settings className="h-4 w-4" />
            <span>Settings &amp; Formulas</span>
          </span>
        </Link>

        {/* ONLY visible to Owner Admin */}
        {accessStatus.isAdmin && (
          <Link
            href="/admin"
            onClick={() => setMobileNavOpen(false)}
            className={navLinkClass(pathname === "/admin")}
          >
            <span className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-amber-400" />
              <span>Admin Approvals</span>
            </span>
          </Link>
        )}
      </div>

      {/* Sidebar Bottom Session & License Status */}
      <div className="mt-4 space-y-2">
        {accessStatus.authenticated ? (
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)] truncate">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-500" />
                <span className="truncate">{accessStatus.userName}</span>
              </span>
              {accessStatus.isAdmin && (
                <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-400">
                  Admin
                </span>
              )}
            </div>
            <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
              {accessStatus.userEmail}
            </p>

            {!accessStatus.isAdmin && (
              <div className="mt-2">
                {accessStatus.subscription ? (
                  <div className="rounded-lg bg-[var(--ok-bg)] px-2 py-1 text-[10px] font-bold text-[var(--ok-fg)]">
                    {accessStatus.subscription.plan_name} •{" "}
                    {formatRemainingTime(
                      accessStatus.subscription.expires_at,
                      accessStatus.serverNow
                    )}
                  </div>
                ) : (
                  <Link
                    href="/pricing"
                    onClick={() => setMobileNavOpen(false)}
                    className="block rounded-lg bg-amber-500/15 px-2 py-1 text-center text-[10px] font-bold text-amber-500 hover:bg-amber-500/25"
                  >
                    {accessStatus.latestRequest?.status === "pending"
                      ? "Payment Pending Approval"
                      : "Activate Paid Plan →"}
                  </Link>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text-muted)] transition hover:border-red-400/50 hover:text-red-500"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        ) : (
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3 text-xs">
            <p className="font-semibold text-[var(--text-primary)]">
              Engineer Portal
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
              Sign in with Gmail to save projects &amp; activate CAD access.
            </p>
            <Link
              href="/login"
              onClick={() => setMobileNavOpen(false)}
              className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[var(--brand-primary)] px-2.5 py-2 text-xs font-bold text-white hover:bg-[var(--brand-hover)]"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Sign In with Gmail</span>
            </Link>
          </div>
        )}

        {/* Sidebar Vertical Skyscraper Ad (160x600 Desktop) */}
        <div className="hidden justify-center pt-1 lg:flex">
          <AdSlot slotId="sidebar_skyscraper" />
        </div>
      </div>
    </div>
  );

  const blockedByPaywall =
    requirePaidPlan && !allowPublicView && !accessStatus.hasActiveAccess;
  const paidPreviewLocked =
    requirePaidPlan && allowPublicView && !accessStatus.hasActiveAccess;

  return (
    <AccessContext.Provider value={{ accessStatus, refreshAccessStatus }}>
      <div className="flex min-h-screen flex-col overflow-x-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        {/* Top Engineering Header */}
        <header className="no-print sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-md">
          <div className="flex h-14 items-center justify-between gap-2 px-3 sm:px-4">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              {/* Mobile Sidebar Toggle */}
              <button
                type="button"
                onClick={() => setMobileNavOpen((p) => !p)}
                className="shrink-0 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1.5 text-[var(--text-primary)] hover:bg-[var(--bg-muted)] lg:hidden"
                aria-label="Toggle Left Sidebar"
                aria-expanded={mobileNavOpen}
                title="Show / Hide Left Toolbar"
              >
                {mobileNavOpen ? (
                  <X className="h-4 w-4" />
                ) : (
                  <Menu className="h-4 w-4" />
                )}
              </button>

              {/* Desktop / Laptop Sidebar Toggle */}
              <button
                type="button"
                onClick={toggleDesktopSidebar}
                className="hidden shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)] lg:inline-flex"
                aria-label="Toggle Left Sidebar"
                aria-expanded={desktopSidebarOpen}
                title={
                  desktopSidebarOpen
                    ? "Hide Left Toolbar"
                    : "Show Left Toolbar"
                }
              >
                {desktopSidebarOpen ? (
                  <PanelLeftClose className="h-4 w-4 text-[var(--brand-primary)]" />
                ) : (
                  <PanelLeftOpen className="h-4 w-4 text-[var(--brand-primary)]" />
                )}
              </button>

              <Link
                href={accessStatus.authenticated ? "/dashboard" : "/"}
                className="flex min-w-0 items-center gap-2"
              >
                <img
                  src="/ia-logo.png"
                  alt="Auto L-Section Studio"
                  width={36}
                  height={36}
                  className="h-8 w-8 shrink-0 rounded-lg object-contain sm:h-9 sm:w-9"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-bold tracking-tight text-[var(--text-primary)] sm:text-base">
                      Auto L-Section Studio
                    </span>
                    <span className="hidden rounded-full border border-[var(--brand-primary)]/30 bg-[var(--brand-primary)]/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--brand-primary)] sm:inline-block">
                      Irrigation Engineering
                    </span>
                  </div>
                  <p className="hidden text-[11px] text-[var(--text-muted)] md:block">
                    Canal &amp; Drain CAD Drafting &amp; Interval Calculation
                  </p>
                </div>
              </Link>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {accessStatus.subscription && !accessStatus.isAdmin && (
                <span className="hidden items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-[var(--ok-bg)] px-2.5 py-1 text-[11px] font-bold text-[var(--ok-fg)] md:inline-flex">
                  <Crown className="h-3.5 w-3.5" />
                  {formatRemainingTime(
                    accessStatus.subscription.expires_at,
                    accessStatus.serverNow
                  )}
                </span>
              )}

              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-muted)] sm:px-2.5"
                title="Toggle Light / Dark Mode"
              >
                {theme === "dark" ? (
                  <Sun className="h-3.5 w-3.5 text-amber-400" />
                ) : (
                  <Moon className="h-3.5 w-3.5 text-sky-600" />
                )}
                <span className="hidden sm:inline">
                  {theme === "dark" ? "Light Mode" : "Dark Mode"}
                </span>
              </button>

              {accessStatus.authenticated ? (
                <>
                  <div className="hidden items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs sm:flex">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    <span className="font-semibold text-[var(--text-primary)]">
                      {accessStatus.userName}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1.5 text-xs font-semibold text-[var(--text-muted)] transition hover:border-red-400/50 hover:text-red-500 sm:px-2.5"
                    title="Sign Out"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span className="hidden md:inline">Logout</span>
                  </button>
                </>
              ) : (
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-primary)] px-2.5 py-1.5 text-xs font-bold text-white hover:bg-[var(--brand-hover)]"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Sign In</span>
                </Link>
              )}
            </div>
          </div>
        </header>

        <div className="flex flex-1">
          {/* Desktop Sidebar (Show / Hide on click) */}
          {desktopSidebarOpen && (
            <aside className="no-print hidden w-60 shrink-0 border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] lg:block">
              <div className="sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto">
                {sidebarContent}
              </div>
            </aside>
          )}

          {/* Mobile Drawer */}
          {mobileNavOpen && (
            <div className="no-print fixed inset-0 z-50 flex lg:hidden">
              <div
                className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
                onClick={() => setMobileNavOpen(false)}
              />
              <aside className="relative z-10 w-64 border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl">
                {sidebarContent}
              </aside>
            </div>
          )}

          {/* Main Workspace */}
          <main className="min-w-0 flex-1">
            {blockedByPaywall ? (
              <SubscriptionPaywall
                accessStatus={accessStatus}
                onRefreshStatus={refreshAccessStatus}
                featureLabel={featureLabel}
              />
            ) : (
              <>
                {paidPreviewLocked && (
                  <div className="no-print mx-auto max-w-[1680px] px-3 pt-3 sm:px-5 sm:pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-[var(--warn-bg)] px-4 py-2.5 text-xs text-[var(--warn-fg)]">
                      <div className="flex items-center gap-2">
                        <Lock className="h-4 w-4 shrink-0" />
                        <span>
                          <strong>Paid Module (Preview Only):</strong>{" "}
                          {featureLabel || "This CAD module"} requires an active PKR package to edit survey tables, import Excel, save to cloud, or export DXF / PDF / Excel / SVG / Print.
                        </span>
                      </div>
                      <Link
                        href="/pricing"
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[var(--brand-primary)] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[var(--brand-hover)]"
                      >
                        Activate Paid Plan →
                      </Link>
                    </div>
                  </div>
                )}
                {children}
              </>
            )}
          </main>
        </div>
      </div>
    </AccessContext.Provider>
  );
}
