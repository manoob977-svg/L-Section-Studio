"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, Lock, ShieldAlert, User } from "lucide-react";

export default function PrivateAdminPortalPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAdminSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Access denied.");
      router.replace("/admin");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid Admin credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="cad-grid-bg flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] p-4 text-[var(--text-primary)]">
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-2xl">
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-xl bg-amber-500/15 p-2.5 text-amber-500">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-base font-bold">Owner Admin Access</h1>
            <p className="text-xs text-[var(--text-muted)]">
              Private administrative verification console
            </p>
          </div>
        </div>

        <form onSubmit={handleAdminSignIn} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
              Admin Username
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
              Admin Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/40 bg-[var(--milestone-bg)] px-3 py-2 text-xs text-[var(--milestone-fg)]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-amber-700 disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <KeyRound className="h-4 w-4" />
            )}
            Unlock Admin Console
          </button>
        </form>
      </div>
    </div>
  );
}
