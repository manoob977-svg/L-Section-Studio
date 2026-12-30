"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  Award,
  Ban,
  Banknote,
  CheckCircle2,
  Clock,
  CloudUpload,
  Database,
  Download,
  Eye,
  FileSpreadsheet,
  Globe,
  History,
  Loader2,
  Lock,
  Mail,
  MapPin,
  RefreshCw,
  Save,
  Search,
  Server,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
  XCircle,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { EngineeringShell, useAccessStatus } from "@/components/EngineeringShell";
import { DEFAULT_PAYMENT_CONFIG, formatRemainingTime } from "@/lib/plans";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import type {
  AdminAuditLogRecord,
  AdminProjectBackupSummary,
  BackupSnapshotRecord,
  CustomerProfileRecord,
  PaymentConfig,
  PaymentRequestRecord,
  SignInLogRecord,
} from "@/types/l-section";

interface ActiveSubRow {
  user_id: string;
  user_email: string;
  plan_id: string;
  plan_name: string;
  duration_days: number;
  amount_pkr: number;
  starts_at: string;
  expires_at: string;
  approved_by: string | null;
}

interface BackupSnapshotWithUrls extends BackupSnapshotRecord {
  download_xlsx_url?: string | null;
  download_json_url?: string | null;
}

function downloadBase64File(base64: string, fileName: string, mime: string) {
  const binStr = atob(base64);
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) {
    bytes[i] = binStr.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function AdminConsoleContent() {
  const router = useRouter();
  const { accessStatus } = useAccessStatus();

  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState<PaymentRequestRecord[]>([]);
  const [subscriptions, setSubscriptions] = useState<ActiveSubRow[]>([]);
  const [customers, setCustomers] = useState<CustomerProfileRecord[]>([]);
  const [projects, setProjects] = useState<AdminProjectBackupSummary[]>([]);
  const [signInLogs, setSignInLogs] = useState<SignInLogRecord[]>([]);
  const [backups, setBackups] = useState<BackupSnapshotWithUrls[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLogRecord[]>([]);
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig>(
    DEFAULT_PAYMENT_CONFIG
  );
  const [serviceRoleConfigured, setServiceRoleConfigured] = useState(false);
  const [adminBackupEmail, setAdminBackupEmail] = useState("manoob977@gmail.com");
  const [resendConfigured, setResendConfigured] = useState(false);
  const [serverNowMs, setServerNowMs] = useState<number | null>(null);
  const supabaseReady = isSupabaseConfigured();

  const [filterTab, setFilterTab] = useState<
    "pending" | "approved" | "rejected" | "all"
  >("pending");
  const [paymentSearchQuery, setPaymentSearchQuery] = useState("");
  const [auditTab, setAuditTab] = useState<
    | "new_grant"
    | "accepted"
    | "all_backup"
    | "signins"
    | "backups"
    | "audit_logs"
    | "system_health"
  >("new_grant");
  const [searchQuery, setSearchQuery] = useState("");
  const [expiringOnly, setExpiringOnly] = useState(false);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [receiptModalUrl, setReceiptModalUrl] = useState<string | null>(null);
  const [receiptZoom, setReceiptZoom] = useState(1);

  // Quick Reject Modal state
  const [rejectModalReq, setRejectModalReq] =
    useState<PaymentRequestRecord | null>(null);
  const [rejectPreset, setRejectPreset] = useState("Wrong Amount");
  const [rejectCustomNote, setRejectCustomNote] = useState("");

  // Block / Suspend Modal state
  const [blockModalUser, setBlockModalUser] =
    useState<CustomerProfileRecord | null>(null);
  const [blockReason, setBlockReason] = useState("Fake receipt / Spam activity");

  // Receiver Config Confirm Modal state
  const [receiverConfirmOpen, setReceiverConfirmOpen] = useState(false);
  const [receiverAdminPin, setReceiverAdminPin] = useState("");

  // Manual Grant / Reyat Access State
  const [manualEmail, setManualEmail] = useState("");
  const [manualDays, setManualDays] = useState<number>(1);
  const [manualCustomPkr, setManualCustomPkr] = useState<string>("");
  const [manualGrantNote, setManualGrantNote] = useState<string>("");

  // Customer loyalty inline edits keyed by user_id
  const [loyaltyEdits, setLoyaltyEdits] = useState<
    Record<
      string,
      { is_permanent: boolean; discount_percent: number; admin_note: string }
    >
  >({});

  // Backup state
  const [backupTargetEmail, setBackupTargetEmail] = useState("");
  const [runningBackup, setRunningBackup] = useState(false);
  const [lastGmailUrl, setLastGmailUrl] = useState<string | null>(null);
  const manualGrantFormRef = useRef<HTMLFormElement>(null);

  const [savingConfig, setSavingConfig] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(
    null
  );

  const showToast = (text: string, type: "ok" | "err" = "ok") => {
    setToast({ text, type });
    setTimeout(() => setToast((p) => (p?.text === text ? null : p)), 5000);
  };

  const fetchAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/payments", { cache: "no-store" });
      if (res.status === 403) {
        router.replace("/dashboard");
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load admin data.");
      setRequests(data.requests ?? []);
      setSubscriptions(data.subscriptions ?? []);
      const loadedCustomers: CustomerProfileRecord[] = data.customers ?? [];
      setCustomers(loadedCustomers);
      setProjects(data.projects ?? []);
      setSignInLogs(data.signInLogs ?? []);
      setBackups(data.backups ?? []);
      setAuditLogs(data.auditLogs ?? []);
      if (data.paymentConfig) setPaymentConfig(data.paymentConfig);
      setServiceRoleConfigured(Boolean(data.serviceRoleConfigured));
      if (data.adminBackupEmail) {
        setAdminBackupEmail(data.adminBackupEmail);
        setBackupTargetEmail((prev) => prev || data.adminBackupEmail);
      }
      setResendConfigured(Boolean(data.resendConfigured));
      if (data.serverNow) {
        const parsedServerMs = new Date(data.serverNow).getTime();
        if (Number.isFinite(parsedServerMs)) setServerNowMs(parsedServerMs);
      }

      const nextEdits: Record<
        string,
        { is_permanent: boolean; discount_percent: number; admin_note: string }
      > = {};
      for (const c of loadedCustomers) {
        nextEdits[c.user_id] = {
          is_permanent: Boolean(c.is_permanent),
          discount_percent: Number(c.discount_percent ?? 0),
          admin_note: c.admin_note ?? "",
        };
      }
      setLoyaltyEdits(nextEdits);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to load admin data.",
        "err"
      );
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (!accessStatus.isAdmin) {
      router.replace("/dashboard");
      return;
    }
    fetchAdminData();
  }, [accessStatus.isAdmin, fetchAdminData, router]);

  if (!accessStatus.isAdmin) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-6">
        <div className="rounded-2xl border border-red-500/30 bg-[var(--milestone-bg)] p-6 text-center text-sm text-[var(--milestone-fg)]">
          <ShieldAlert className="mx-auto mb-2 h-8 w-8" />
          Owner Admin privileges required.
        </div>
      </div>
    );
  }

  const handleReview = async (
    requestId: string,
    action: "approve" | "reject",
    overrideNote?: string | null
  ) => {
    const adminNote = overrideNote ?? null;

    setBusyId(requestId);
    try {
      const res = await fetch("/api/admin/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, requestId, adminNote }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Action failed.");
      showToast(
        action === "approve"
          ? "Payment approved and timed user access activated!"
          : "Payment request rejected."
      );
      setRejectModalReq(null);
      await fetchAdminData();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Action failed.",
        "err"
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleBlockUser = async (
    cust: CustomerProfileRecord,
    shouldBlock: boolean,
    reasonText?: string
  ) => {
    setBusyId(`block-${cust.user_id}`);
    try {
      const res = await fetch("/api/admin/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: shouldBlock ? "block_user" : "unblock_user",
          userId: cust.user_id,
          userEmail: cust.user_email,
          userName: cust.user_name,
          reason: reasonText || "Suspended by Admin",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Action failed.");
      showToast(
        shouldBlock
          ? `Blocked ${cust.user_email} and revoked active access.`
          : `Unblocked ${cust.user_email}.`
      );
      setBlockModalUser(null);
      await fetchAdminData();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Action failed.",
        "err"
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleRevoke = async (userId: string) => {
    if (!window.confirm("Revoke active subscription for this user?")) return;
    setBusyId(userId);
    try {
      const res = await fetch("/api/admin/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "revoke", userId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Revoke failed.");
      showToast("User access revoked.");
      await fetchAdminData();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Revoke failed.",
        "err"
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleManualGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyId("manual-grant");
    try {
      const res = await fetch("/api/admin/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "grant_manual",
          userEmail: manualEmail,
          durationDays: manualDays,
          customAmountPkr: manualCustomPkr.trim() === "" ? null : Number(manualCustomPkr),
          grantNote: manualGrantNote.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Grant failed.");
      showToast(`Granted ${manualDays} day(s) access to ${manualEmail}!`);
      setManualEmail("");
      setManualCustomPkr("");
      setManualGrantNote("");
      await fetchAdminData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Grant failed.", "err");
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveCustomerLoyalty = async (cust: CustomerProfileRecord) => {
    const edit = loyaltyEdits[cust.user_id];
    if (!edit) return;
    setBusyId(`loyalty-${cust.user_id}`);
    try {
      const res = await fetch("/api/admin/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_customer_loyalty",
          userId: cust.user_id,
          userEmail: cust.user_email,
          userName: cust.user_name,
          isPermanent: edit.is_permanent,
          discountPercent: edit.discount_percent,
          adminNote: edit.admin_note,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save loyalty.");
      showToast(`Saved VIP / Reyat settings for ${cust.user_email}`);
      await fetchAdminData();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save loyalty.",
        "err"
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleRunBackup = async (mode: "xlsx" | "json" | "gmail") => {
    setRunningBackup(true);
    try {
      const res = await fetch("/api/admin/backup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetEmail: backupTargetEmail || adminBackupEmail,
          sendEmail: mode === "gmail",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Backup failed.");

      if (mode === "json" && data.jsonBase64) {
        downloadBase64File(
          data.jsonBase64,
          data.fileNameJson,
          "application/json"
        );
        showToast("JSON Backup downloaded & archived to Supabase Cloud!");
      } else if (data.xlsxBase64) {
        downloadBase64File(
          data.xlsxBase64,
          data.fileNameXlsx,
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );
        if (mode === "gmail") {
          setLastGmailUrl(data.gmailComposeUrl || null);
          if (data.emailStatus === "emailed_automatically") {
            showToast(
              `Excel & JSON backup emailed directly to ${backupTargetEmail}!`
            );
          } else {
            if (data.gmailComposeUrl) {
              window.open(data.gmailComposeUrl, "_blank", "noopener,noreferrer");
            }
            showToast(
              `Excel backup downloaded + saved to Cloud! Gmail draft opened for ${backupTargetEmail} (attach the downloaded .xlsx if needed).`
            );
          }
        } else {
          showToast("Complete Excel Backup downloaded & archived to Cloud!");
        }
      }

      await fetchAdminData();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Backup failed.",
        "err"
      );
    } finally {
      setRunningBackup(false);
    }
  };

  const handleSavePaymentConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setReceiverAdminPin("");
    setReceiverConfirmOpen(true);
  };

  const handleConfirmSavePaymentConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      const res = await fetch("/api/admin/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_payment_config",
          confirmChange: true,
          adminPin: receiverAdminPin,
          ...paymentConfig,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed.");
      setReceiverConfirmOpen(false);
      setReceiverAdminPin("");
      showToast("Raast ID & JazzCash receiver details updated & audit logged!");
      await fetchAdminData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Save failed.", "err");
    } finally {
      setSavingConfig(false);
    }
  };

  const nowMs = serverNowMs ?? Date.now();
  const twelveHoursMs = 12 * 60 * 60 * 1000;
  const pendingCount = requests.filter((r) => r.status === "pending").length;
  const activeSubsCount = subscriptions.filter(
    (s) => new Date(s.expires_at).getTime() > nowMs
  ).length;
  const expiringSoonCount = subscriptions.filter((s) => {
    const diff = new Date(s.expires_at).getTime() - nowMs;
    return diff > 0 && diff <= twelveHoursMs;
  }).length;
  const totalRevenue = requests
    .filter((r) => r.status === "approved")
    .reduce((sum, r) => sum + (r.amount_pkr || 0), 0);
  const permanentVipCount = customers.filter((c) => c.is_permanent).length;

  const payQ = paymentSearchQuery.trim().toLowerCase();
  const visibleRequests = (
    filterTab === "all"
      ? requests
      : requests.filter((r) => r.status === filterTab)
  ).filter((r) => {
    if (!payQ) return true;
    return (
      r.user_email.toLowerCase().includes(payQ) ||
      (r.user_name ?? "").toLowerCase().includes(payQ) ||
      r.transaction_id.toLowerCase().includes(payQ) ||
      r.sender_account.toLowerCase().includes(payQ) ||
      (r.ip_address ?? "").toLowerCase().includes(payQ) ||
      (r.area_location ?? "").toLowerCase().includes(payQ)
    );
  });

  const visibleSubscriptions = expiringOnly
    ? subscriptions.filter((s) => {
        const diff = new Date(s.expires_at).getTime() - nowMs;
        return diff > 0 && diff <= twelveHoursMs;
      })
    : subscriptions;

  const qLower = searchQuery.trim().toLowerCase();
  const filteredCustomers = qLower
    ? customers.filter(
        (c) =>
          c.user_email.toLowerCase().includes(qLower) ||
          (c.user_name ?? "").toLowerCase().includes(qLower) ||
          (c.last_ip ?? "").toLowerCase().includes(qLower) ||
          (c.last_area ?? "").toLowerCase().includes(qLower)
      )
    : customers;

  const filteredSignIns = qLower
    ? signInLogs.filter(
        (l) =>
          l.user_email.toLowerCase().includes(qLower) ||
          (l.user_name ?? "").toLowerCase().includes(qLower) ||
          (l.ip_address ?? "").toLowerCase().includes(qLower) ||
          (l.area_location ?? "").toLowerCase().includes(qLower)
      )
    : signInLogs;

  const newGrantUsers = filteredCustomers.filter(
    (c) => c.grant_status !== "granted"
  );
  const acceptedGrantUsers = filteredCustomers.filter(
    (c) => c.grant_status === "granted"
  );
  const totalNewCount = customers.filter((c) => c.grant_status !== "granted").length;
  const totalAcceptedCount = customers.filter(
    (c) => c.grant_status === "granted"
  ).length;
  const filteredProjects = qLower
    ? projects.filter(
        (p) =>
          (p.user_email ?? "").toLowerCase().includes(qLower) ||
          p.title.toLowerCase().includes(qLower) ||
          p.category.toLowerCase().includes(qLower)
      )
    : projects;

  return (
    <div className="mx-auto max-w-[1520px] space-y-6 p-4 sm:p-6">
      {/* Header */}
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-500/15 p-3 text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-[var(--text-primary)]">
                Owner Admin — Payment Verification, IP/Area Audit &amp; Backups
              </h1>
              <p className="text-xs text-[var(--text-muted)]">
                Verify Raast / JazzCash payments, track Gmail sign-ins (IP &amp; Area), reward Permanent VIP customers (Reyat), and export/backup to Gmail.
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
            <Lock className="h-3 w-3" />
            Admin Only • RLS &amp; noindex Active
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleRunBackup("xlsx")}
            disabled={runningBackup}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-500/20 disabled:opacity-60 dark:text-emerald-400"
          >
            <Download className="h-3.5 w-3.5" />
            Quick Excel Backup
          </button>
          <button
            type="button"
            onClick={fetchAdminData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {!serviceRoleConfigured && (
        <div className="rounded-xl border border-amber-500/40 bg-[var(--warn-bg)] px-4 py-3 text-xs text-[var(--warn-fg)]">
          <strong>Recommended:</strong> Add{" "}
          <code>SUPABASE_SERVICE_ROLE_KEY</code> in <code>.env.local</code> and
          Vercel Environment Variables so Admin actions, sign-in IP logs, and Cloud Backups work seamlessly.
        </div>
      )}

      {toast && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs font-semibold ${
            toast.type === "err"
              ? "border-red-500/40 bg-[var(--milestone-bg)] text-[var(--milestone-fg)]"
              : "border-emerald-500/40 bg-[var(--ok-bg)] text-[var(--ok-fg)]"
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Pending Approvals</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold text-amber-500">
            {pendingCount}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Active Paid Users</span>
            <Users className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold text-emerald-500">
            {activeSubsCount}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Expiring &lt; 12 hrs ({expiringSoonCount})</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold text-[var(--text-primary)]">
            {permanentVipCount} VIP{" "}
            <span className="text-xs font-semibold text-[var(--text-muted)]">
              ({customers.length} users)
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Approved Revenue (PKR)</span>
            <Banknote className="h-4 w-4 text-[var(--brand-primary)]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold text-[var(--brand-primary)]">
            PKR Rs. {totalRevenue.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Payment Requests Queue (With IP, Area & Exact Timestamps) */}
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[var(--text-primary)]">
            Raast &amp; JazzCash Payment Requests (Who, When, IP &amp; Area)
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1 text-xs font-semibold">
              {(
                [
                  { id: "pending", label: `New / Pending (${pendingCount})` },
                  {
                    id: "approved",
                    label: `Accepted (${requests.filter((r) => r.status === "approved").length})`,
                  },
                  {
                    id: "rejected",
                    label: `Rejected (${requests.filter((r) => r.status === "rejected").length})`,
                  },
                  { id: "all", label: `All (${requests.length})` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFilterTab(t.id)}
                  className={`rounded-lg px-3 py-1 transition ${
                    filterTab === t.id
                      ? "bg-[var(--brand-primary)] text-white"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={paymentSearchQuery}
                onChange={(e) => setPaymentSearchQuery(e.target.value)}
                placeholder="Search TID / Gmail..."
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] py-1.5 pl-8 pr-3 text-xs outline-none focus:border-sky-500"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-left text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                <th className="px-3 py-2.5">User &amp; Submitted</th>
                <th className="px-3 py-2.5">IP &amp; Area</th>
                <th className="px-3 py-2.5">Package</th>
                <th className="px-3 py-2.5">Method &amp; TID</th>
                <th className="px-3 py-2.5">Receipt</th>
                <th className="px-3 py-2.5">Status / Reviewed</th>
                <th className="px-3 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {visibleRequests.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-[var(--text-muted)]"
                  >
                    No payment requests in this tab.
                  </td>
                </tr>
              ) : (
                visibleRequests.map((req) => (
                  <tr key={req.id} className="hover:bg-[var(--bg-subtle)]">
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-[var(--text-primary)]">
                        {req.user_email}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {req.user_name ? `${req.user_name} • ` : ""}
                        {new Date(req.created_at).toLocaleString()}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-mono text-[11px] text-[var(--text-primary)]">
                        {req.ip_address || "—"}
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                        <MapPin className="h-3 w-3 shrink-0 text-sky-400" />
                        {req.area_location || "—"}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 font-mono">
                      <div className="font-bold text-[var(--text-primary)]">
                        {req.duration_days} Day(s)
                      </div>
                      <div className="text-[11px] text-emerald-500">
                        PKR {req.amount_pkr.toLocaleString()}
                        {req.discount_percent ? ` (${req.discount_percent}% Reyat)` : ""}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-bold uppercase">
                        {req.payment_method} • {req.sender_account}
                      </div>
                      <div className="font-mono text-[11px] font-bold text-sky-400">
                        TID: {req.transaction_id}
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      {req.receipt_url ? (
                        <button
                          type="button"
                          onClick={() => {
                            setReceiptZoom(1);
                            setReceiptModalUrl(req.receipt_url!);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-[11px] font-semibold text-sky-600 hover:bg-sky-500/20 dark:text-sky-400"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </button>
                      ) : (
                        <span className="text-[var(--text-muted)]">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          req.status === "approved"
                            ? "bg-[var(--ok-bg)] text-[var(--ok-fg)]"
                            : req.status === "rejected"
                              ? "bg-[var(--milestone-bg)] text-[var(--milestone-fg)]"
                              : "bg-[var(--warn-bg)] text-[var(--warn-fg)]"
                        }`}
                      >
                        {req.status}
                      </span>
                      {req.reviewed_at && (
                        <div className="mt-1 text-[10px] text-[var(--text-muted)]">
                          {new Date(req.reviewed_at).toLocaleString()}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      {req.status === "pending" && (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => handleReview(req.id, "approve")}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            {busyId === req.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-3 w-3" />
                            )}
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => {
                              setRejectPreset("Wrong Amount");
                              setRejectCustomNote("");
                              setRejectModalReq(req);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                          >
                            <XCircle className="h-3 w-3" />
                            Reject
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Management & Approvals */}
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
        <div className="mb-3">
          <h2 className="text-sm font-bold text-[var(--text-primary)]">
            User Management &amp; Approvals
          </h2>
        </div>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setAuditTab("new_grant")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                auditTab === "new_grant"
                  ? "bg-amber-600 text-white"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              New / Pending Grant ({totalNewCount})
            </button>
            <button
              type="button"
              onClick={() => setAuditTab("accepted")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                auditTab === "accepted"
                  ? "bg-emerald-600 text-white"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Accepted Grants ({totalAcceptedCount})
            </button>
            <button
              type="button"
              onClick={() => setAuditTab("all_backup")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                auditTab === "all_backup"
                  ? "bg-[var(--brand-primary)] text-white"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Award className="h-3.5 w-3.5" />
              Complete Gmail Data ({customers.length})
            </button>
            <button
              type="button"
              onClick={() => setAuditTab("signins")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                auditTab === "signins"
                  ? "bg-[var(--brand-primary)] text-white"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Activity className="h-3.5 w-3.5" />
              Sign-In Logs &amp; IP/Area ({signInLogs.length})
            </button>
            <button
              type="button"
              onClick={() => setAuditTab("backups")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                auditTab === "backups"
                  ? "bg-[var(--brand-primary)] text-white"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <CloudUpload className="h-3.5 w-3.5" />
              Backup &amp; Gmail ({backups.length})
            </button>
            <button
              type="button"
              onClick={() => setAuditTab("audit_logs")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                auditTab === "audit_logs"
                  ? "bg-[var(--brand-primary)] text-white"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <History className="h-3.5 w-3.5" />
              Audit Log ({auditLogs.length})
            </button>
            <button
              type="button"
              onClick={() => setAuditTab("system_health")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
                auditTab === "system_health"
                  ? "bg-[var(--brand-primary)] text-white"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Server className="h-3.5 w-3.5" />
              System Health
            </button>
          </div>

          {auditTab !== "backups" && auditTab !== "system_health" && (
            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Gmail, IP, Area, Project..."
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] py-1.5 pl-8 pr-3 text-xs outline-none focus:border-sky-500"
              />
            </div>
          )}
        </div>

        {/* TAB 1 & 2 & 3: New Grant Users / Accepted Grant Users / Complete Gmail Data */}
        {(auditTab === "new_grant" ||
          auditTab === "accepted" ||
          auditTab === "all_backup") && (() => {
          const tableRows =
            auditTab === "new_grant"
              ? newGrantUsers
              : auditTab === "accepted"
                ? acceptedGrantUsers
                : filteredCustomers;

          return (
            <div className="space-y-5">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-left text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                      <th className="px-3 py-2.5">Gmail &amp; Activity</th>
                      <th className="px-3 py-2.5">Last IP &amp; Area</th>
                      <th className="px-3 py-2.5">Grant / Plan Status</th>
                      <th className="px-3 py-2.5">Projects &amp; Paid</th>
                      <th className="px-3 py-2.5">Permanent VIP</th>
                      <th className="px-3 py-2.5">Reyat %</th>
                      <th className="px-3 py-2.5">Admin Note</th>
                      <th className="px-3 py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)]">
                    {tableRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={8}
                          className="px-4 py-8 text-center text-[var(--text-muted)]"
                        >
                          {auditTab === "new_grant"
                            ? "No new / ungranted Gmail users."
                            : auditTab === "accepted"
                              ? "No currently accepted active grants."
                              : "No Gmail users recorded yet."}
                        </td>
                      </tr>
                    ) : (
                      tableRows.map((c) => {
                        const edit = loyaltyEdits[c.user_id] ?? {
                          is_permanent: Boolean(c.is_permanent),
                          discount_percent: Number(c.discount_percent ?? 0),
                          admin_note: c.admin_note ?? "",
                        };
                        const isGranted = c.grant_status === "granted";
                        return (
                          <tr key={c.user_id} className="hover:bg-[var(--bg-subtle)]">
                            <td className="px-3 py-2.5">
                              <div className="flex flex-wrap items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                                <span>{c.user_email}</span>
                                {edit.is_permanent && (
                                  <span className="rounded-full bg-violet-500/20 px-2 py-0.5 text-[10px] font-bold text-violet-500 dark:text-violet-400">
                                    VIP
                                  </span>
                                )}
                                {c.is_blocked && (
                                  <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-400">
                                    BLOCKED
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-[var(--text-muted)]">
                                {c.user_name || "Engineer"} • Last:{" "}
                                {c.last_seen_at
                                  ? new Date(c.last_seen_at).toLocaleString()
                                  : "—"}
                              </div>
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="font-mono text-[11px]">
                                {c.last_ip || "—"}
                              </div>
                              <div className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                                <MapPin className="h-3 w-3 shrink-0 text-sky-400" />
                                {c.last_area || "—"}
                              </div>
                            </td>
                            <td className="px-3 py-2.5">
                              {isGranted && c.active_expires_at ? (
                                <div>
                                  <span className="rounded-full bg-[var(--ok-bg)] px-2 py-0.5 text-[10px] font-bold text-[var(--ok-fg)]">
                                    ACCEPTED • {formatRemainingTime(c.active_expires_at, nowMs)}
                                  </span>
                                  <div className="mt-1 text-[11px] text-[var(--text-muted)]">
                                    {c.active_plan_name} (Rs.{" "}
                                    {(c.active_amount_pkr || 0).toLocaleString()})
                                  </div>
                                </div>
                              ) : c.grant_status === "pending_payment" ? (
                                <div>
                                  <span className="rounded-full bg-[var(--warn-bg)] px-2 py-0.5 text-[10px] font-bold text-[var(--warn-fg)]">
                                    PENDING PAYMENT
                                  </span>
                                  {c.latest_payment_tid && (
                                    <div className="mt-1 font-mono text-[10px] text-sky-400">
                                      TID: {c.latest_payment_tid}
                                    </div>
                                  )}
                                </div>
                              ) : c.grant_status === "expired" ? (
                                <span className="rounded-full bg-[var(--milestone-bg)] px-2 py-0.5 text-[10px] font-bold text-[var(--milestone-fg)]">
                                  EXPIRED
                                </span>
                              ) : (
                                <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-500">
                                  NEW USER (NO GRANT)
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2.5 font-mono">
                              <div>
                                {c.sign_in_count || 0} logins •{" "}
                                {c.projects_count || 0} projects
                              </div>
                              <div className="text-[11px] text-emerald-500">
                                Paid: Rs. {(c.total_approved_pkr || 0).toLocaleString()} (
                                {c.total_payments_count || 0})
                              </div>
                            </td>
                            <td className="px-3 py-2.5">
                              <label className="inline-flex cursor-pointer items-center gap-1.5">
                                <input
                                  type="checkbox"
                                  checked={edit.is_permanent}
                                  onChange={(e) =>
                                    setLoyaltyEdits((prev) => ({
                                      ...prev,
                                      [c.user_id]: {
                                        ...edit,
                                        is_permanent: e.target.checked,
                                      },
                                    }))
                                  }
                                  className="h-4 w-4 accent-violet-500"
                                />
                                <span className="text-[11px]">Permanent</span>
                              </label>
                            </td>
                            <td className="px-3 py-2.5">
                              <input
                                type="number"
                                min={0}
                                max={100}
                                value={edit.discount_percent}
                                onChange={(e) =>
                                  setLoyaltyEdits((prev) => ({
                                    ...prev,
                                    [c.user_id]: {
                                      ...edit,
                                      discount_percent: Math.max(
                                        0,
                                        Math.min(100, Number(e.target.value) || 0)
                                      ),
                                    },
                                  }))
                                }
                                className="w-16 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-1 font-mono text-xs outline-none focus:border-sky-500"
                              />
                            </td>
                            <td className="px-3 py-2.5">
                              <input
                                type="text"
                                value={edit.admin_note}
                                onChange={(e) =>
                                  setLoyaltyEdits((prev) => ({
                                    ...prev,
                                    [c.user_id]: {
                                      ...edit,
                                      admin_note: e.target.value,
                                    },
                                  }))
                                }
                                placeholder="Area / Reyat reason..."
                                className="w-36 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-1 text-xs outline-none focus:border-sky-500"
                              />
                            </td>
                            <td className="px-3 py-2.5 text-right">
                              <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  disabled={busyId === `loyalty-${c.user_id}`}
                                  onClick={() => handleSaveCustomerLoyalty(c)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-[var(--brand-primary)] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[var(--brand-hover)] disabled:opacity-50"
                                >
                                  {busyId === `loyalty-${c.user_id}` ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : (
                                    <Save className="h-3 w-3" />
                                  )}
                                  Save
                                </button>
                                {!c.is_blocked && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setManualEmail(c.user_email);
                                      setManualGrantNote(
                                        edit.is_permanent
                                          ? "Permanent Customer Reyat"
                                          : "Special Discount"
                                      );
                                      manualGrantFormRef.current?.scrollIntoView({
                                        behavior: "smooth",
                                        block: "center",
                                      });
                                    }}
                                    className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-[11px] font-semibold text-emerald-600 hover:bg-emerald-500/20 dark:text-emerald-400"
                                  >
                                    {isGranted ? "Extend" : "Grant"}
                                  </button>
                                )}
                                {isGranted && (
                                  <button
                                    type="button"
                                    onClick={() => handleRevoke(c.user_id)}
                                    className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-2 py-1 text-[11px] font-semibold text-amber-600 hover:bg-amber-500/20 dark:text-amber-400"
                                    title="Revoke Grant"
                                  >
                                    Revoke
                                  </button>
                                )}
                                {c.is_blocked ? (
                                  <button
                                    type="button"
                                    disabled={busyId === `block-${c.user_id}`}
                                    onClick={() => handleToggleBlockUser(c, false)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-2 py-1 text-[11px] font-semibold text-emerald-600 hover:bg-emerald-500/20 dark:text-emerald-400"
                                    title="Restore / Unblock User"
                                  >
                                    Unblock
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={busyId === `block-${c.user_id}`}
                                    onClick={() => {
                                      setBlockReason("Fake receipt / Spam activity");
                                      setBlockModalUser(c);
                                    }}
                                    className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-500/20 dark:text-rose-400"
                                    title="Block / Suspend User"
                                  >
                                    <Ban className="h-3 w-3" />
                                    Block
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Saved User Projects Backup Data inside Complete Gmail Data Tab */}
              {auditTab === "all_backup" && (
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3">
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                    Saved Engineering Projects by Gmail Users ({filteredProjects.length})
                  </h3>
                  <div className="max-h-60 overflow-auto">
                    <table className="w-full border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[var(--border-hairline)] text-left text-[11px] uppercase text-[var(--text-muted)]">
                          <th className="py-1.5 pr-3">User Gmail</th>
                          <th className="py-1.5 pr-3">Project Title</th>
                          <th className="py-1.5 pr-3">Module / Type</th>
                          <th className="py-1.5 pr-3">RD Range</th>
                          <th className="py-1.5">Last Updated</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-hairline)]">
                        {filteredProjects.length === 0 ? (
                          <tr>
                            <td
                              colSpan={5}
                              className="py-4 text-center text-[var(--text-muted)]"
                            >
                              No cloud projects saved yet.
                            </td>
                          </tr>
                        ) : (
                          filteredProjects.map((pr) => (
                            <tr key={pr.id}>
                              <td className="py-1.5 pr-3 font-semibold">
                                {pr.user_email}
                              </td>
                              <td className="py-1.5 pr-3">{pr.title}</td>
                              <td className="py-1.5 pr-3 uppercase text-[11px] text-[var(--brand-primary)]">
                                {pr.category}
                                {pr.channel_type ? ` • ${pr.channel_type}` : ""}
                              </td>
                              <td className="py-1.5 pr-3 font-mono text-[11px]">
                                {pr.begin_rd} → {pr.finish_rd}
                              </td>
                              <td className="py-1.5 font-mono text-[11px] text-[var(--text-muted)]">
                                {new Date(pr.updated_at).toLocaleString()}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* TAB 2: Sign-In Audit Logs (Who signed in, Gmail, Time, IP & Area) */}
        {auditTab === "signins" && (
          <div className="max-h-96 overflow-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-left text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="px-3 py-2.5">Date &amp; Time</th>
                  <th className="px-3 py-2.5">Gmail &amp; User</th>
                  <th className="px-3 py-2.5">IP Address</th>
                  <th className="px-3 py-2.5">Area / Location</th>
                  <th className="px-3 py-2.5">Provider &amp; Device</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {filteredSignIns.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-[var(--text-muted)]"
                    >
                      No sign-in logs recorded yet (will record automatically on every user login after migration 004).
                    </td>
                  </tr>
                ) : (
                  filteredSignIns.map((log) => (
                    <tr key={log.id} className="hover:bg-[var(--bg-subtle)]">
                      <td className="px-3 py-2 font-mono text-[11px]">
                        {new Date(log.signed_in_at).toLocaleString()}
                      </td>
                      <td className="px-3 py-2">
                        <div className="font-semibold text-[var(--text-primary)]">
                          {log.user_email}
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)]">
                          {log.user_name || "—"}
                        </div>
                      </td>
                      <td className="px-3 py-2 font-mono text-[11px]">
                        <span className="inline-flex items-center gap-1">
                          <Globe className="h-3 w-3 text-emerald-400" />
                          {log.ip_address || "—"}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <span className="inline-flex items-center gap-1 text-[11px]">
                          <MapPin className="h-3 w-3 text-sky-400" />
                          {log.area_location || "—"}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-[11px] text-[var(--text-muted)]">
                        <span className="uppercase font-semibold text-[var(--text-primary)]">
                          {log.auth_provider}
                        </span>{" "}
                        • {log.user_agent || "Browser"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 3: Backup & Gmail Archive */}
        {auditTab === "backups" && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4 lg:grid-cols-12">
              <div className="space-y-2 lg:col-span-5">
                <label className="block text-xs font-semibold text-[var(--text-muted)]">
                  Admin Backup Gmail Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="email"
                    value={backupTargetEmail}
                    onChange={(e) => setBackupTargetEmail(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-2 pl-9 pr-3 text-xs outline-none focus:border-sky-500"
                  />
                </div>
                <p className="text-[11px] text-[var(--text-muted)]">
                  {resendConfigured
                    ? "Auto-email active via Resend API — Excel & JSON files will be delivered directly to this Gmail."
                    : "Saves permanent backup in Supabase Cloud Storage, downloads Excel (.xlsx), and opens a ready-to-send Gmail draft to this address."}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 lg:col-span-7 lg:justify-end">
                <button
                  type="button"
                  disabled={runningBackup}
                  onClick={() => handleRunBackup("gmail")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
                >
                  {runningBackup ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Mail className="h-4 w-4" />
                  )}
                  Backup &amp; Send to Gmail
                </button>
                <button
                  type="button"
                  disabled={runningBackup}
                  onClick={() => handleRunBackup("xlsx")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  <FileSpreadsheet className="h-4 w-4" />
                  Download Excel (.xlsx)
                </button>
                <button
                  type="button"
                  disabled={runningBackup}
                  onClick={() => handleRunBackup("json")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-muted)] disabled:opacity-60"
                >
                  <Download className="h-4 w-4" />
                  Download JSON
                </button>
              </div>
            </div>

            {lastGmailUrl && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-500/40 bg-sky-500/10 px-4 py-2.5 text-xs">
                <span>
                  Backup summary ready for Gmail! If popup was blocked, click here to open Gmail Compose:
                </span>
                <a
                  href={lastGmailUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg bg-sky-600 px-3 py-1 font-bold text-white hover:bg-sky-700"
                >
                  Open Gmail Draft
                </a>
              </div>
            )}

            <div className="max-h-64 overflow-auto">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-left text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                    <th className="px-3 py-2">Backup Date</th>
                    <th className="px-3 py-2">Gmail Target</th>
                    <th className="px-3 py-2">Records Included</th>
                    <th className="px-3 py-2">Revenue</th>
                    <th className="px-3 py-2 text-right">Download Cloud Copy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {backups.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="px-4 py-6 text-center text-[var(--text-muted)]"
                      >
                        No cloud backups saved yet. Click &quot;Backup &amp; Send to Gmail&quot; or &quot;Download Excel&quot; above to create your first snapshot.
                      </td>
                    </tr>
                  ) : (
                    backups.map((b) => (
                      <tr key={b.id} className="hover:bg-[var(--bg-subtle)]">
                        <td className="px-3 py-2 font-mono text-[11px]">
                          {new Date(b.created_at).toLocaleString()}
                        </td>
                        <td className="px-3 py-2">
                          <div>{b.emailed_to || "—"}</div>
                          <div className="text-[10px] uppercase text-[var(--text-muted)]">
                            {b.email_status}
                          </div>
                        </td>
                        <td className="px-3 py-2 font-mono text-[11px]">
                          {b.users_count} users • {b.signins_count} logins •{" "}
                          {b.payments_count} payments
                        </td>
                        <td className="px-3 py-2 font-mono text-emerald-400">
                          Rs. {(b.total_revenue_pkr || 0).toLocaleString()}
                        </td>
                        <td className="px-3 py-2 text-right">
                          <div className="inline-flex gap-1.5">
                            {b.download_xlsx_url && (
                              <a
                                href={b.download_xlsx_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded bg-emerald-600/20 px-2 py-1 text-[11px] font-semibold text-emerald-400 hover:bg-emerald-600/30"
                              >
                                .XLSX
                              </a>
                            )}
                            {b.download_json_url && (
                              <a
                                href={b.download_json_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded bg-sky-600/20 px-2 py-1 text-[11px] font-semibold text-sky-400 hover:bg-sky-600/30"
                              >
                                .JSON
                              </a>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 6: Immutable Admin Audit Log */}
        {auditTab === "audit_logs" && (
          <div className="max-h-96 overflow-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-left text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="px-3 py-2.5">Date &amp; Time</th>
                  <th className="px-3 py-2.5">Admin Actor</th>
                  <th className="px-3 py-2.5">Action</th>
                  <th className="px-3 py-2.5">Target User</th>
                  <th className="px-3 py-2.5">IP &amp; Area</th>
                  <th className="px-3 py-2.5">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-[var(--text-muted)]"
                    >
                      No audit events logged yet (run migration 005_security_hardening.sql to enable immutable audit logging).
                    </td>
                  </tr>
                ) : (
                  auditLogs
                    .filter((a) => {
                      if (!qLower) return true;
                      return (
                        a.actor_email.toLowerCase().includes(qLower) ||
                        a.action.toLowerCase().includes(qLower) ||
                        (a.target_user_email ?? "").toLowerCase().includes(qLower) ||
                        (a.ip_address ?? "").toLowerCase().includes(qLower)
                      );
                    })
                    .map((a) => (
                      <tr key={a.id} className="hover:bg-[var(--bg-subtle)]">
                        <td className="px-3 py-2 font-mono text-[11px]">
                          {new Date(a.created_at).toLocaleString()}
                        </td>
                        <td className="px-3 py-2 font-semibold">
                          {a.actor_email}
                        </td>
                        <td className="px-3 py-2">
                          <span className="rounded-full bg-[var(--bg-muted)] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[var(--text-primary)]">
                            {a.action}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-[11px]">
                          {a.target_user_email || a.target_id || "—"}
                        </td>
                        <td className="px-3 py-2 font-mono text-[11px]">
                          <div>{a.ip_address || "—"}</div>
                          <div className="text-[10px] text-[var(--text-muted)]">
                            {a.area_location || "—"}
                          </div>
                        </td>
                        <td className="max-w-xs truncate px-3 py-2 font-mono text-[10px] text-[var(--text-muted)]">
                          {JSON.stringify(a.details)}
                        </td>
                      </tr>
                    ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 7: Admin-Only System Health & Deployment Readiness */}
        {auditTab === "system_health" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-emerald-500" />
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  Supabase Database &amp; Vercel Deployment Readiness
                </h3>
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

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3">
                <p className="text-[11px] text-[var(--text-muted)]">Service Role Key</p>
                <p className={`mt-1 font-bold ${serviceRoleConfigured ? "text-emerald-600 dark:text-emerald-400" : "text-amber-500"}`}>
                  {serviceRoleConfigured ? "Configured (Server-Side RLS Bypass Ready)" : "Missing SUPABASE_SERVICE_ROLE_KEY"}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3">
                <p className="text-[11px] text-[var(--text-muted)]">Resend Auto-Email</p>
                <p className={`mt-1 font-bold ${resendConfigured ? "text-emerald-600 dark:text-emerald-400" : "text-[var(--text-muted)]"}`}>
                  {resendConfigured ? "Configured" : "Gmail Draft Fallback"}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3">
                <p className="text-[11px] text-[var(--text-muted)]">Receipts Storage</p>
                <p className="mt-1 font-bold text-emerald-600 dark:text-emerald-400">
                  Private Bucket (Signed URLs, JPG/PNG/WEBP ≤ 5 MB)
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3">
                <p className="text-[11px] text-[var(--text-muted)]">Search Engine Indexing</p>
                <p className="mt-1 font-bold text-emerald-600 dark:text-emerald-400">
                  Blocked (noindex, nofollow + robots.txt)
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 text-xs text-[var(--text-muted)] md:grid-cols-2">
              <div className="space-y-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5">
                <p className="font-bold text-[var(--text-primary)]">
                  1. Supabase Migrations &amp; Gmail OAuth Setup
                </p>
                <p>
                  Run migrations <code>001</code> through <code>005_security_hardening.sql</code> in your Supabase SQL Editor (enables Unique TID constraint, Immutable Audit Logs, User Blocking, and Private Storage).
                </p>
              </div>
              <div className="space-y-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5">
                <p className="font-bold text-[var(--text-primary)]">
                  2. Vercel Environment Variables
                </p>
                <p>
                  Configure <code>NEXT_PUBLIC_SUPABASE_URL</code>,{" "}
                  <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>,{" "}
                  <code>SUPABASE_SERVICE_ROLE_KEY</code>,{" "}
                  <code>ADMIN_PASSWORD</code>, and optional{" "}
                  <code>ADMIN_RECEIVER_PIN</code> / <code>GEMINI_API_KEY</code> in Vercel Project Settings.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Split: Active Subscriptions + Manual Grant / Reyat & Raast/JazzCash Receiver Config */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Active Subscriptions + Manual Grant / Reyat */}
        <div className="space-y-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Active User Licenses &amp; Manual / Reyat Grant
            </h2>
            <button
              type="button"
              onClick={() => setExpiringOnly((p) => !p)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                expiringOnly
                  ? "border-amber-500 bg-amber-500/15 text-amber-600 dark:text-amber-400"
                  : "border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Clock className="h-3 w-3" />
              Expiring &lt; 12 hrs ({expiringSoonCount})
            </button>
          </div>

          <form
            ref={manualGrantFormRef}
            onSubmit={handleManualGrant}
            className="grid grid-cols-1 gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3 sm:grid-cols-12 sm:items-end"
          >
            <div className="sm:col-span-5">
              <label className="mb-1 block text-[11px] font-semibold text-[var(--text-muted)]">
                User Gmail
              </label>
              <input
                type="email"
                required
                value={manualEmail}
                onChange={(e) => setManualEmail(e.target.value)}
                placeholder="user@gmail.com"
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs outline-none focus:border-sky-500"
              />
            </div>
            <div className="sm:col-span-4">
              <label className="mb-1 block text-[11px] font-semibold text-[var(--text-muted)]">
                Duration
              </label>
              <select
                value={manualDays}
                onChange={(e) => setManualDays(Number(e.target.value))}
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs outline-none"
              >
                <option value={1}>1 Day (Rs. 5,000)</option>
                <option value={3}>3 Days (Rs. 12,000)</option>
                <option value={5}>5 Days (Rs. 20,000)</option>
                <option value={7}>7 Days (VIP Weekly)</option>
                <option value={15}>15 Days (VIP Half-Month)</option>
                <option value={30}>30 Days (Permanent Monthly)</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="mb-1 block text-[11px] font-semibold text-[var(--text-muted)]">
                Reyat PKR (Opt)
              </label>
              <input
                type="number"
                min={0}
                value={manualCustomPkr}
                onChange={(e) => setManualCustomPkr(e.target.value)}
                placeholder="e.g. 500"
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs outline-none focus:border-sky-500"
              />
            </div>
            <div className="sm:col-span-9">
              <input
                type="text"
                value={manualGrantNote}
                onChange={(e) => setManualGrantNote(e.target.value)}
                placeholder="Optional note (e.g. Permanent Customer Reyat / Free Bonus Day)"
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs outline-none"
              />
            </div>
            <div className="sm:col-span-3">
              <button
                type="submit"
                disabled={busyId === "manual-grant"}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[var(--brand-primary)] px-3 py-1.5 text-xs font-bold text-white hover:bg-[var(--brand-hover)]"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Grant Access
              </button>
            </div>
          </form>

          <div className="max-h-72 overflow-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-left text-[11px] uppercase text-[var(--text-muted)]">
                  <th className="py-2 pr-2">User</th>
                  <th className="py-2 pr-2">Plan</th>
                  <th className="py-2 pr-2">Remaining</th>
                  <th className="py-2 text-right">Revoke</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {visibleSubscriptions.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="py-6 text-center text-[var(--text-muted)]"
                    >
                      {expiringOnly
                        ? "No active licenses expiring within 12 hours."
                        : "No active licenses."}
                    </td>
                  </tr>
                ) : (
                  visibleSubscriptions.map((s) => {
                    const diffMs = new Date(s.expires_at).getTime() - nowMs;
                    const expired = diffMs <= 0;
                    const expiringSoon = diffMs > 0 && diffMs <= twelveHoursMs;
                    return (
                      <tr key={s.user_id}>
                        <td className="py-2 pr-2 font-semibold">
                          {s.user_email}
                        </td>
                        <td className="py-2 pr-2">
                          {s.plan_name}
                          <div className="text-[10px] text-[var(--text-muted)]">
                            Rs. {(s.amount_pkr || 0).toLocaleString()}
                          </div>
                        </td>
                        <td className="py-2 pr-2">
                          <div className="flex flex-wrap items-center gap-1">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                expired
                                  ? "bg-[var(--milestone-bg)] text-[var(--milestone-fg)]"
                                  : "bg-[var(--ok-bg)] text-[var(--ok-fg)]"
                              }`}
                            >
                              {formatRemainingTime(s.expires_at, nowMs)}
                            </span>
                            {expiringSoon && (
                              <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                                Expiring &lt; 12h
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-2 text-right">
                          <button
                            type="button"
                            onClick={() => handleRevoke(s.user_id)}
                            className="rounded p-1 text-[var(--text-muted)] hover:bg-red-500/10 hover:text-red-500"
                            title="Revoke Access"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Raast ID & JazzCash Receiver Settings */}
        <form
          onSubmit={handleSavePaymentConfig}
          className="space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 lg:col-span-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              Raast ID &amp; JazzCash Receiver Settings
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-400">
              <Lock className="h-3 w-3" />
              Confirm Required
            </span>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
              Raast ID / IBAN
            </label>
            <input
              type="text"
              required
              value={paymentConfig.raast_id}
              onChange={(e) =>
                setPaymentConfig((p) => ({ ...p, raast_id: e.target.value }))
              }
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 font-mono text-xs outline-none focus:border-sky-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
              Raast Account Title
            </label>
            <input
              type="text"
              required
              value={paymentConfig.raast_title}
              onChange={(e) =>
                setPaymentConfig((p) => ({ ...p, raast_title: e.target.value }))
              }
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-xs outline-none focus:border-sky-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
              JazzCash Account Number
            </label>
            <input
              type="text"
              required
              value={paymentConfig.jazzcash_number}
              onChange={(e) =>
                setPaymentConfig((p) => ({
                  ...p,
                  jazzcash_number: e.target.value,
                }))
              }
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 font-mono text-xs outline-none focus:border-sky-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
              JazzCash Account Title
            </label>
            <input
              type="text"
              required
              value={paymentConfig.jazzcash_title}
              onChange={(e) =>
                setPaymentConfig((p) => ({
                  ...p,
                  jazzcash_title: e.target.value,
                }))
              }
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-xs outline-none focus:border-sky-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[var(--text-muted)]">
              Payment Instructions
            </label>
            <textarea
              rows={2}
              value={paymentConfig.instructions}
              onChange={(e) =>
                setPaymentConfig((p) => ({
                  ...p,
                  instructions: e.target.value,
                }))
              }
              className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-xs outline-none focus:border-sky-500"
            />
          </div>

          <button
            type="submit"
            disabled={savingConfig}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--brand-hover)] disabled:opacity-60"
          >
            {savingConfig ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            Save Receiver Accounts
          </button>
        </form>
      </div>

      {/* Receipt Image Zoom Lightbox Modal */}
      {receiptModalUrl && (
        <div
          onClick={() => setReceiptModalUrl(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-2.5">
              <span className="text-xs font-bold text-[var(--text-primary)]">
                Private Signed Receipt Preview ({Math.round(receiptZoom * 100)}%)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setReceiptZoom((z) => Math.max(0.5, z - 0.25))}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
                  title="Zoom Out"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setReceiptZoom((z) => Math.min(3, z + 0.25))}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1.5 text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
                  title="Zoom In"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setReceiptZoom(1)}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => setReceiptModalUrl(null)}
                  className="rounded-lg bg-rose-600 p-1.5 text-white hover:bg-rose-700"
                  title="Close"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-auto bg-slate-950/60 p-4 text-center">
              <img
                src={receiptModalUrl}
                alt="Payment Receipt"
                style={{
                  transform: `scale(${receiptZoom})`,
                  transformOrigin: "top center",
                }}
                className="mx-auto max-h-[75vh] w-auto rounded-xl object-contain transition-transform"
              />
            </div>
          </div>
        </div>
      )}

      {/* Quick Reject Reason Modal */}
      {rejectModalReq && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Reject Payment Request
              </h3>
              <button
                type="button"
                onClick={() => setRejectModalReq(null)}
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              User: <strong>{rejectModalReq.user_email}</strong> • TID:{" "}
              <code className="font-mono">{rejectModalReq.transaction_id}</code>
            </p>

            <div className="mt-3 space-y-2.5">
              <label className="block text-[11px] font-semibold text-[var(--text-muted)]">
                Quick Rejection Reason
              </label>
              <select
                value={rejectPreset}
                onChange={(e) => setRejectPreset(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-xs outline-none focus:border-rose-500"
              >
                <option value="Wrong Amount">Wrong Amount</option>
                <option value="Invalid / Duplicate TID">Invalid / Duplicate TID</option>
                <option value="Blurry / Unreadable Receipt">Blurry / Unreadable Receipt</option>
                <option value="Payment Not Received Yet">Payment Not Received Yet</option>
                <option value="Custom">Custom Reason...</option>
              </select>

              <input
                type="text"
                value={rejectCustomNote}
                onChange={(e) => setRejectCustomNote(e.target.value)}
                placeholder="Optional extra note for user..."
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-xs outline-none focus:border-rose-500"
              />
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectModalReq(null)}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === rejectModalReq.id}
                onClick={() => {
                  const reason =
                    rejectPreset === "Custom"
                      ? rejectCustomNote.trim() || "Rejected by Admin"
                      : rejectCustomNote.trim()
                        ? `${rejectPreset} — ${rejectCustomNote.trim()}`
                        : rejectPreset;
                  handleReview(rejectModalReq.id, "reject", reason);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {busyId === rejectModalReq.id && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                )}
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Block / Suspend User Modal */}
      {blockModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
                <AlertTriangle className="h-4 w-4" />
                <h3 className="text-sm font-bold">Block / Suspend User</h3>
              </div>
              <button
                type="button"
                onClick={() => setBlockModalUser(null)}
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              Suspending <strong>{blockModalUser.user_email}</strong> will immediately revoke any active license and block new payment requests.
            </p>
            <div className="mt-3">
              <label className="mb-1 block text-[11px] font-semibold text-[var(--text-muted)]">
                Suspension Reason
              </label>
              <input
                type="text"
                value={blockReason}
                onChange={(e) => setBlockReason(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-xs outline-none focus:border-rose-500"
              />
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBlockModalUser(null)}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === `block-${blockModalUser.user_id}`}
                onClick={() =>
                  handleToggleBlockUser(blockModalUser, true, blockReason)
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                <Ban className="h-3.5 w-3.5" />
                Confirm Block
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Receiver Account Update Security Confirmation Modal */}
      {receiverConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleConfirmSavePaymentConfig}
            className="w-full max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                <Lock className="h-4 w-4" />
                <h3 className="text-sm font-bold">
                  Confirm Receiver Account Change
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReceiverConfirmOpen(false)}
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3 text-xs">
              <p>
                <strong>Raast ID:</strong>{" "}
                <code className="font-mono">{paymentConfig.raast_id}</code>
              </p>
              <p>
                <strong>JazzCash:</strong>{" "}
                <code className="font-mono">{paymentConfig.jazzcash_number}</code>
              </p>
            </div>

            <div className="mt-3">
              <label className="mb-1 block text-[11px] font-semibold text-[var(--text-muted)]">
                Enter Admin Password / Receiver PIN
              </label>
              <input
                type="password"
                required
                autoFocus
                value={receiverAdminPin}
                onChange={(e) => setReceiverAdminPin(e.target.value)}
                placeholder="Admin password or ADMIN_RECEIVER_PIN"
                className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-xs outline-none focus:border-amber-500"
              />
              <p className="mt-1 text-[10px] text-[var(--text-muted)]">
                This action is logged with your IP address and timestamp in the immutable Admin Audit Log.
              </p>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReceiverConfirmOpen(false)}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingConfig}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--brand-hover)] disabled:opacity-50"
              >
                {savingConfig && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Verify &amp; Save Accounts
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading Admin Console...</div>}>
      <EngineeringShell>
        <AdminConsoleContent />
      </EngineeringShell>
    </Suspense>
  );
}
