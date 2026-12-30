"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Loader2,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import {
  getStoredUiTheme,
  resolveActiveSession,
  setLocalSession,
  setStoredUiTheme,
} from "@/lib/storage";
import {
  createSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const supabaseReady = isSupabaseConfigured();

  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setTheme(getStoredUiTheme());
    try {
      const params = new URLSearchParams(window.location.search);
      const errParam = params.get("error");
      const errDesc = params.get("error_description");
      if (errParam === "auth_callback_failed") {
        setError(
          "Gmail sign-in session could not be verified. Please try again."
        );
      } else if (errDesc || errParam) {
        setError(errDesc || errParam);
      }
    } catch {}
    resolveActiveSession().then((session) => {
      if (session) router.replace("/dashboard");
    });
  }, [router]);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    setStoredUiTheme(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (!supabaseReady) {
      setError("Authentication service is not configured.");
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail.includes("@")) {
      setError("Please enter a valid Gmail or Email address.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      if (authMode === "signin") {
        const { data, error: signInErr } =
          await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password,
          });
        if (signInErr) throw signInErr;
        try {
          sessionStorage.removeItem("als_access_cache_v1");
          sessionStorage.removeItem("als_signin_audit_ts_v1");
        } catch {}
        setLocalSession({
          mode: "supabase",
          username: data.user?.email?.split("@")[0] || "Engineer",
          email: data.user?.email || cleanEmail,
          provider: "email",
          signedInAt: new Date().toISOString(),
        });
        router.replace("/dashboard");
      } else {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
        });
        if (signUpErr) throw signUpErr;
        if (data.session) {
          try {
            sessionStorage.removeItem("als_access_cache_v1");
            sessionStorage.removeItem("als_signin_audit_ts_v1");
          } catch {}
          setLocalSession({
            mode: "supabase",
            username: data.user?.email?.split("@")[0] || "Engineer",
            email: data.user?.email || cleanEmail,
            provider: "email",
            signedInAt: new Date().toISOString(),
          });
          router.replace("/dashboard");
        } else {
          setMessage(
            "Account created! Check your Gmail inbox to confirm, then sign in."
          );
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    if (!supabaseReady) {
      setError("Google (Gmail) OAuth is not configured yet.");
      return;
    }

    setGoogleLoading(true);
    try {
      sessionStorage.removeItem("als_access_cache_v1");
      sessionStorage.removeItem("als_signin_audit_ts_v1");
    } catch {}
    try {
      const supabase = createSupabaseBrowserClient();
      const host = window.location.hostname;
      const isLocal = host === "localhost" || host === "127.0.0.1";
      const isPreviewVercel =
        host.endsWith(".vercel.app") && host !== "l-section-studio.vercel.app";
      const envSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");
      const safeProdOrigin =
        envSiteUrl && !envSiteUrl.includes("-projects.vercel.app")
          ? envSiteUrl
          : "https://l-section-studio.vercel.app";
      const callbackOrigin = isLocal
        ? window.location.origin
        : isPreviewVercel
          ? safeProdOrigin
          : window.location.origin;

      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${callbackOrigin}/auth/callback`,
          queryParams: {
            access_type: "offline",
            prompt: "consent",
          },
        },
      });
      if (oauthErr) throw oauthErr;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Google Sign-In failed."
      );
      setGoogleLoading(false);
    }
  };

  return (
    <div className="cad-grid-bg relative flex min-h-screen flex-col justify-between bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Top Bar */}
      <header className="flex items-center justify-between px-6 py-4">
        <Link href="/" className="flex items-center gap-3">
          <img
            src="/ia-logo.png"
            alt="Auto L-Section Studio"
            width={40}
            height={40}
            className="h-10 w-10 rounded-xl object-contain"
          />
          <div>
            <span className="block text-base font-bold tracking-tight">
              Auto L-Section Studio
            </span>
            <p className="text-[11px] text-[var(--text-muted)]">
              Punjab Irrigation &amp; Drainage Engineering Console
            </p>
          </div>
        </Link>

        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold shadow-xs transition hover:bg-[var(--bg-muted)]"
        >
          {theme === "dark" ? (
            <Sun className="h-3.5 w-3.5 text-amber-400" />
          ) : (
            <Moon className="h-3.5 w-3.5 text-sky-600" />
          )}
          <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
        </button>
      </header>

      {/* Main Split Card */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center gap-3 px-4 py-6">
        <div className="w-full">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Engineer Sign In", href: "/login" },
            ]}
          />
        </div>
        <div className="grid w-full grid-cols-1 overflow-hidden rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl lg:grid-cols-12">
          {/* Left Hero Digital Engineering Visual */}
          <div className="relative flex flex-col justify-between bg-slate-950 p-6 text-white lg:col-span-7 lg:p-8">
            <img
              src="/images/login-hero.webp"
              alt="Civil Irrigation Engineering Digital Blueprint"
              width={1344}
              height={756}
              fetchPriority="high"
              className="absolute inset-0 h-full w-full object-cover opacity-65"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/65 to-slate-950/40" />

            <div className="relative z-10 flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/40 bg-cyan-500/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-cyan-300 backdrop-blur-xs">
                <ShieldCheck className="h-3.5 w-3.5" />
                Engineering Portal • v2.0
              </span>
            </div>

            <div className="relative z-10 mt-12 space-y-4">
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                Unified Canal &amp; Drain Longitudinal Section Suite
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-slate-300">
                Draft New &amp; Revised L-Sections, compute station-by-station RD intervals with AI Vision OCR, customize Punjab Irrigation stamps, and export AutoCAD DXF, 2-Sheet Excel &amp; Plotter PDF drawings.
              </p>

              <div className="grid grid-cols-2 gap-2.5 pt-2 sm:grid-cols-4">
                {[
                  "Canal New / Rev",
                  "Drain New / Rev",
                  "Interval & AI OCR",
                  "DXF / PDF / Excel",
                ].map((tag) => (
                  <div
                    key={tag}
                    className="rounded-xl border border-white/15 bg-slate-900/75 px-3 py-2 text-center text-[11px] font-semibold text-cyan-200 backdrop-blur-xs"
                  >
                    {tag}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Auth Form (Gmail / Email Only — No Public Admin Login) */}
          <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-5">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-[var(--text-primary)]">
                Engineer Sign In
              </h2>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Sign in with your Gmail (Google) or registered email account to enter Canal L-Section Software.
              </p>
            </div>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={googleLoading}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-muted)] disabled:opacity-60"
            >
              {googleLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <svg className="h-4 w-4" viewBox="0 0 24 24">
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.71 2.88c2.17-2 3.71-4.94 3.71-8.7z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c3.24 0 5.95-1.08 7.93-2.91l-3.71-2.88c-1.08.72-2.45 1.16-4.22 1.16-3.04 0-5.62-2.05-6.54-4.81L1.8 16.4C3.61 20.31 7.5 23 12 23z"
                  />
                </svg>
              )}
              <span>Continue with Gmail (Google)</span>
            </button>

            <div className="my-4 flex items-center gap-3">
              <div className="h-px flex-1 bg-[var(--border-hairline)]" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Or Email &amp; Password
              </span>
              <div className="h-px flex-1 bg-[var(--border-hairline)]" />
            </div>

            <div className="mb-4 flex rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setAuthMode("signin")}
                className={`flex-1 rounded-lg py-1.5 transition ${
                  authMode === "signin"
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                    : "text-[var(--text-muted)]"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setAuthMode("signup")}
                className={`flex-1 rounded-lg py-1.5 transition ${
                  authMode === "signup"
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs"
                    : "text-[var(--text-muted)]"
                }`}
              >
                Register Gmail
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                  Gmail / Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="engineer@gmail.com"
                    className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] py-2.5 pl-9 pr-3 text-sm text-[var(--text-primary)] outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] py-2.5 pl-9 pr-3 text-sm text-[var(--text-primary)] outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-xl border border-red-500/40 bg-[var(--milestone-bg)] px-3 py-2 text-xs text-[var(--milestone-fg)]">
                  {error}
                </div>
              )}

              {message && (
                <div className="rounded-xl border border-emerald-500/40 bg-[var(--ok-bg)] px-3 py-2 text-xs text-[var(--ok-fg)]">
                  {message}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[var(--brand-hover)] disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ArrowRight className="h-4 w-4" />
                )}
                <span>
                  {authMode === "signin"
                    ? "Sign In to Canal L-Section Software"
                    : "Create Engineer Account"}
                </span>
              </button>
            </form>

            {/* Plan Preview Note */}
            <div className="mt-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-[11px] text-[var(--text-muted)]">
              <strong className="text-[var(--text-primary)]">
                Access Packages (PKR):
              </strong>{" "}
              1 Day Rs. 5,000 • 3 Days Rs. 12,000 • 5 Days Rs. 20,000 via Raast ID &amp; JazzCash.
            </div>
          </div>
        </div>
      </main>

      <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 px-4 py-3 text-center text-[11px] text-[var(--text-muted)]">
        <span>Auto L-Section Studio v2.0 • Civil &amp; Irrigation Engineering Suite</span>
        <span className="flex flex-wrap items-center gap-3 font-semibold">
          <Link href="/" className="hover:text-[var(--brand-primary)]">Home</Link>
          <Link href="/about" className="hover:text-[var(--brand-primary)]">About</Link>
          <Link href="/contact" className="hover:text-[var(--brand-primary)]">Contact</Link>
          <Link href="/disclaimer" className="hover:text-[var(--brand-primary)]">Disclaimer</Link>
          <Link href="/privacy-policy" className="hover:text-[var(--brand-primary)]">Privacy Policy</Link>
        </span>
      </footer>
    </div>
  );
}
