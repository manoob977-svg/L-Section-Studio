"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Loader2,
  Lock,
  MessageCircle,
  RefreshCw,
  Shield,
  ShieldCheck,
  Smartphone,
  Upload,
  XCircle,
} from "lucide-react";
import { PAID_PLANS } from "@/lib/plans";
import type { AccessStatusResponse, PlanId } from "@/types/l-section";

interface SubscriptionPaywallProps {
  accessStatus: AccessStatusResponse;
  onRefreshStatus: () => Promise<void>;
  featureLabel?: string;
}

export function SubscriptionPaywall({
  accessStatus,
  onRefreshStatus,
  featureLabel = "L-Section Engineering Studio",
}: SubscriptionPaywallProps) {
  const [selectedPlan, setSelectedPlan] = useState<PlanId>("3_day");
  const [paymentMethod, setPaymentMethod] = useState<"raast" | "jazzcash">(
    "raast"
  );
  const [senderAccount, setSenderAccount] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const activePlanObj =
    PAID_PLANS.find((p) => p.id === selectedPlan) || PAID_PLANS[1];
  const cfg = accessStatus.paymentConfig;
  const latest = accessStatus.latestRequest;
  const loyaltyDiscount = Math.max(
    0,
    Math.min(100, accessStatus.loyalty?.discount_percent ?? 0)
  );
  const isPermanentCustomer = Boolean(accessStatus.loyalty?.is_permanent);
  const getFinalPrice = (basePkr: number) =>
    Math.max(0, Math.round((basePkr * (100 - loyaltyDiscount)) / 100));
  const activeFinalPrice = getFinalPrice(activePlanObj.pricePkr);

  const copyText = (val: string, key: string) => {
    navigator.clipboard.writeText(val);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefreshStatus();
    } finally {
      setRefreshing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      const fd = new FormData();
      fd.append("plan_id", selectedPlan);
      fd.append("payment_method", paymentMethod);
      fd.append("sender_account", senderAccount.trim());
      fd.append("transaction_id", transactionId.trim());
      if (receiptFile) {
        fd.append("receipt", receiptFile);
      }

      const res = await fetch("/api/payments", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Payment submission failed.");

      setSuccessMsg(
        `Payment request (TID: ${transactionId.trim()}) submitted! Admin will verify and activate your ${activePlanObj.durationDays}-day access shortly.`
      );
      setSenderAccount("");
      setTransactionId("");
      setReceiptFile(null);
      await onRefreshStatus();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to submit payment."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileChange = (file: File | null) => {
    if (!file) {
      setReceiptFile(null);
      return;
    }
    const allowed = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
    if (file.type && !allowed.has(file.type.toLowerCase())) {
      setError("Only JPG, PNG, or WEBP receipt images are allowed.");
      setReceiptFile(null);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Receipt image must be under 5 MB.");
      setReceiptFile(null);
      return;
    }
    setError(null);
    setReceiptFile(file);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      {accessStatus.isBlocked && (
        <div className="rounded-2xl border border-red-500/40 bg-[var(--milestone-bg)] p-4 text-xs text-[var(--milestone-fg)]">
          <strong>Account Suspended:</strong>{" "}
          {accessStatus.blockedReason ||
            "Your account has been suspended by Admin. Contact support via WhatsApp if you believe this is an error."}
        </div>
      )}
      {/* Header Card */}
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-amber-500/15 p-3 text-amber-500">
              <Lock className="h-6 w-6" />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-amber-500">
                Paid Access Required
              </span>
              <h1 className="text-xl font-bold text-[var(--text-primary)]">
                Activate a Package to Unlock {featureLabel}
              </h1>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Choose your package below, pay via <strong>Raast ID</strong> or{" "}
                <strong>JazzCash</strong> in PKR, and submit your Transaction ID
                (TID). Admin will verify and activate your access for the exact
                duration purchased.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
            />
            Check Approval Status
          </button>
        </div>

        {/* Latest Payment Request Status Banner */}
        {latest?.status === "pending" && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-[var(--warn-bg)] px-4 py-3 text-xs text-[var(--warn-fg)]">
            <div className="flex items-center gap-2.5">
              <Clock className="h-4 w-4 shrink-0" />
              <div>
                <strong>Pending Admin Verification:</strong>{" "}
                {latest.duration_days} Day(s) Plan (PKR{" "}
                {latest.amount_pkr.toLocaleString()}) via{" "}
                {latest.payment_method.toUpperCase()} • TID:{" "}
                <span className="font-mono font-bold">
                  {latest.transaction_id}
                </span>
              </div>
            </div>
            <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase">
              Pending
            </span>
          </div>
        )}

        {latest?.status === "rejected" && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/40 bg-[var(--milestone-bg)] px-4 py-3 text-xs text-[var(--milestone-fg)]">
            <div className="flex items-center gap-2.5">
              <XCircle className="h-4 w-4 shrink-0" />
              <div>
                <strong>Previous Payment Rejected:</strong> TID{" "}
                <span className="font-mono">{latest.transaction_id}</span>
                {latest.admin_note ? ` — Reason: ${latest.admin_note}` : ""}
              </div>
            </div>
            <span className="rounded-full bg-red-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase">
              Rejected
            </span>
          </div>
        )}
      </div>

      {/* Loyalty / Reyat Banner */}
      {(isPermanentCustomer || loyaltyDiscount > 0) && (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs text-emerald-300">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <strong className="text-sm text-emerald-400">
                {isPermanentCustomer ? "Permanent VIP Customer" : "Special Customer Discount"}
              </strong>
              {loyaltyDiscount > 0 && (
                <span className="ml-2 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                  {loyaltyDiscount}% Reyat Applied
                </span>
              )}
              {accessStatus.loyalty?.admin_note && (
                <p className="mt-1 text-[var(--text-muted)]">
                  {accessStatus.loyalty.admin_note}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3 PKR Plans */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {PAID_PLANS.map((plan) => {
          const isSelected = selectedPlan === plan.id;
          const discountedPrice = getFinalPrice(plan.pricePkr);
          return (
            <button
              key={plan.id}
              type="button"
              onClick={() => setSelectedPlan(plan.id)}
              className={`relative flex flex-col justify-between rounded-2xl border p-5 text-left transition ${
                isSelected
                  ? "border-[var(--brand-primary)] bg-[var(--brand-primary)]/10 ring-2 ring-[var(--brand-primary)]"
                  : "border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-sky-500/40"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--brand-primary)]">
                    {plan.durationDays}{" "}
                    {plan.durationDays === 1 ? "Day" : "Days"} Access
                  </span>
                  {plan.badge && (
                    <span className="rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-bold text-amber-500">
                      {plan.badge}
                    </span>
                  )}
                </div>

                <h2 className="mt-2 text-lg font-bold text-[var(--text-primary)]">
                  {plan.name}
                </h2>

                <div className="mt-3 flex items-baseline gap-1.5">
                  <span className="text-xs font-bold text-[var(--text-muted)]">
                    PKR
                  </span>
                  <span className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
                    {discountedPrice.toLocaleString()}
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">/-</span>
                  {loyaltyDiscount > 0 && (
                    <span className="ml-2 text-xs text-[var(--text-muted)] line-through">
                      {plan.pricePkr.toLocaleString()}
                    </span>
                  )}
                </div>

                <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
                  {plan.description}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[var(--border-hairline)] pt-3 text-xs font-bold">
                <span
                  className={
                    isSelected
                      ? "text-[var(--brand-primary)]"
                      : "text-[var(--text-muted)]"
                  }
                >
                  {isSelected ? "Selected Package" : "Click to Select"}
                </span>
                {isSelected && (
                  <CheckCircle2 className="h-4 w-4 text-[var(--brand-primary)]" />
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Payment Instructions + Verification Form */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Raast ID & JazzCash Account Details */}
        <div className="space-y-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 lg:col-span-5">
          <div>
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Step 1: Transfer PKR {activeFinalPrice.toLocaleString()}/-
            </h3>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {cfg.instructions}
            </p>
          </div>

          {/* Raast ID Card */}
          <div
            onClick={() => setPaymentMethod("raast")}
            className={`cursor-pointer rounded-xl border p-4 transition ${
              paymentMethod === "raast"
                ? "border-emerald-500 bg-emerald-500/10"
                : "border-[var(--border-hairline)] bg-[var(--bg-subtle)]"
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-emerald-500" />
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                  Raast ID (Instant Bank Transfer)
                </span>
              </div>
              {paymentMethod === "raast" && (
                <Check className="h-4 w-4 text-emerald-500" />
              )}
            </div>
            <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg bg-[var(--bg-surface)] px-3 py-2">
              <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
                {cfg.raast_id}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  copyText(cfg.raast_id, "raast");
                }}
                className="inline-flex items-center gap-1 rounded bg-[var(--bg-muted)] px-2 py-1 text-[10px] font-bold text-[var(--text-primary)]"
              >
                <Copy className="h-3 w-3" />
                {copiedKey === "raast" ? "Copied!" : "Copy"}
              </button>
            </div>
            <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
              Account Title: <strong>{cfg.raast_title}</strong>
            </p>
          </div>

          {/* JazzCash Card */}
          <div
            onClick={() => setPaymentMethod("jazzcash")}
            className={`cursor-pointer rounded-xl border p-4 transition ${
              paymentMethod === "jazzcash"
                ? "border-rose-500 bg-rose-500/10"
                : "border-[var(--border-hairline)] bg-[var(--bg-subtle)]"
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Smartphone className="h-4 w-4 text-rose-500" />
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                  JazzCash Mobile Account
                </span>
              </div>
              {paymentMethod === "jazzcash" && (
                <Check className="h-4 w-4 text-rose-500" />
              )}
            </div>
            <div className="mt-2.5 flex items-center justify-between gap-2 rounded-lg bg-[var(--bg-surface)] px-3 py-2">
              <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
                {cfg.jazzcash_number}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  copyText(cfg.jazzcash_number, "jazzcash");
                }}
                className="inline-flex items-center gap-1 rounded bg-[var(--bg-muted)] px-2 py-1 text-[10px] font-bold text-[var(--text-primary)]"
              >
                <Copy className="h-3 w-3" />
                {copiedKey === "jazzcash" ? "Copied!" : "Copy"}
              </button>
            </div>
            <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
              Account Title: <strong>{cfg.jazzcash_title}</strong>
            </p>
          </div>
        </div>

        {/* Right: Submit TID & Receipt Form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 lg:col-span-7"
        >
          <div>
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Step 2: Submit Payment Proof for Admin Approval
            </h3>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Selected:{" "}
              <strong className="text-[var(--brand-primary)]">
                {activePlanObj.name} — PKR{" "}
                {activeFinalPrice.toLocaleString()}/-
              </strong>{" "}
              {loyaltyDiscount > 0 && (
                <span className="text-[11px] text-emerald-500">
                  ({loyaltyDiscount}% Reyat applied)
                </span>
              )}{" "}
              via <strong>{paymentMethod.toUpperCase()}</strong>
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                Payment Method Used
              </label>
              <select
                value={paymentMethod}
                onChange={(e) =>
                  setPaymentMethod(e.target.value as "raast" | "jazzcash")
                }
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] outline-none focus:border-sky-500"
              >
                <option value="raast">Raast ID</option>
                <option value="jazzcash">JazzCash</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                Sender Account / Mobile No.
              </label>
              <input
                type="text"
                required
                value={senderAccount}
                onChange={(e) => setSenderAccount(e.target.value)}
                placeholder="e.g. 0300-1234567 or Account Name"
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--text-primary)] outline-none focus:border-sky-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                Transaction ID (TID / Reference Number)
              </label>
              <input
                type="text"
                required
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
                placeholder="Enter Raast / JazzCash TID (e.g. 0987654321)"
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] outline-none focus:border-sky-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
                Payment Receipt Screenshot (Recommended)
              </label>
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-3 text-xs hover:border-sky-500">
                <span className="flex items-center gap-2 text-[var(--text-muted)]">
                  <Upload className="h-4 w-4 text-sky-500" />
                  {receiptFile
                    ? receiptFile.name
                    : "Click to upload payment screenshot (PNG / JPG)"}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
                />
              </label>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-500/40 bg-[var(--milestone-bg)] px-3 py-2 text-xs text-[var(--milestone-fg)]">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="rounded-xl border border-emerald-500/40 bg-[var(--ok-bg)] px-3 py-2 text-xs text-[var(--ok-fg)]">
              {successMsg}
            </div>
          )}

          {accessStatus.authenticated ? (
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[var(--brand-hover)] disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
              <span>
                Submit Payment (PKR {activeFinalPrice.toLocaleString()}) for
                Approval
              </span>
            </button>
          ) : (
            <Link
              href="/login"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[var(--brand-hover)]"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>
                Sign In with Gmail to Submit PKR{" "}
                {activeFinalPrice.toLocaleString()}
              </span>
            </Link>
          )}
        </form>
      </div>

      {/* Trust & Support Highlights */}
      <div className="grid grid-cols-1 gap-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-xs sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--brand-primary)]" />
          <div>
            <p className="text-xs font-bold text-[var(--text-primary)]">
              Fast Verification
            </p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--text-muted)]">
              Approved in minutes during working hours
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <Shield className="mt-0.5 h-5 w-5 shrink-0 text-[var(--brand-primary)]" />
          <div>
            <p className="text-xs font-bold text-[var(--text-primary)]">
              No Auto-Renewal
            </p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--text-muted)]">
              One-time payment, no hidden recurring charges
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[var(--brand-primary)]" />
          <div>
            <p className="text-xs font-bold text-[var(--text-primary)]">
              Secure Raast / JazzCash
            </p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--text-muted)]">
              Direct transfers through official Pakistani gateways
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <MessageCircle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--brand-primary)]" />
          <div>
            <p className="text-xs font-bold text-[var(--text-primary)]">
              Direct WhatsApp Support
            </p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--text-muted)]">
              Need help? Contact support anytime
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
