"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  Award,
  Banknote,
  CheckCircle2,
  Clock,
  CloudUpload,
  Download,
  Eye,
  FileSpreadsheet,
  Globe,
  Loader2,
  Mail,
  MapPin,
  RefreshCw,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { EngineeringShell, useAccessStatus } from "@/components/EngineeringShell";
import { DEFAULT_PAYMENT_CONFIG, formatRemainingTime } from "@/lib/plans";
import type {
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
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig>(
    DEFAULT_PAYMENT_CONFIG
  );
  const [serviceRoleConfigured, setServiceRoleConfigured] = useState(false);
  const [adminBackupEmail, setAdminBackupEmail] = useState("manoob977@gmail.com");
  const [resendConfigured, setResendConfigured] = useState(false);

  const [filterTab, setFilterTab] = useState<
    "pending" | "approved" | "rejected" | "all"
  >("pending");
  const [auditTab, setAuditTab] = useState<
    "new_grant" | "accepted" | "all_backup" | "signins" | "backups"
  >("new_grant");
  const [searchQuery, setSearchQuery] = useState("");

  const [busyId, setBusyId] = useState<string | null>(null);
  const [receiptModalUrl, setReceiptModalUrl] = useState<string | null>(null);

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
      if (data.paymentConfig) setPaymentConfig(data.paymentConfig);
      setServiceRoleConfigured(Boolean(data.serviceRoleConfigured));
      if (data.adminBackupEmail) {
        setAdminBackupEmail(data.adminBackupEmail);
        setBackupTargetEmail((prev) => prev || data.adminBackupEmail);
      }
      setResendConfigured(Boolean(data.resendConfigured));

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
    action: "approve" | "reject"
  ) => {
    let adminNote: string | null = null;
    if (action === "reject") {
      adminNote = window.prompt(
        "Optional rejection reason (e.g. Invalid TID / Amount mismatch):",
        "Transaction ID could not be verified."
      );
      if (adminNote === null) return;
    }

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
    setSavingConfig(true);
    try {
      const res = await fetch("/api/admin/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_payment_config",
          ...paymentConfig,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed.");
      showToast("Raast ID & JazzCash receiver details updated!");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Save failed.", "err");
    } finally {
      setSavingConfig(false);
    }
  };

  const pendingCount = requests.filter((r) => r.status === "pending").length;
  const activeSubsCount = subscriptions.filter(
    (s) => new Date(s.expires_at).getTime() > Date.now()
  ).length;
  const totalRevenue = requests
    .filter((r) => r.status === "approved")
    .reduce((sum, r) => sum + (r.amount_pkr || 0), 0);
  const permanentVipCount = customers.filter((c) => c.is_permanent).length;

  const visibleRequests =
    filterTab === "all"
      ? requests
      : requests.filter((r) => r.status === filterTab);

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
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-amber-500/15 p-3 text-amber-500">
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

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleRunBackup("xlsx")}
            disabled={runningBackup}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/20 disabled:opacity-60"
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
            <span>Registered Users (VIPs)</span>
            <Award className="h-4 w-4 text-violet-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold text-violet-400">
            {customers.length}{" "}
            <span className="text-xs font-semibold text-[var(--text-muted)]">
              ({permanentVipCount} VIP)
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Approved Revenue (PKR)</span>
            <Banknote className="h-4 w-4 text-sky-500" />
          </div>
          <p className="mt-2 font-mono text-2xl font-extrabold text-sky-500">
            Rs. {totalRevenue.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Payment Requests Queue (With IP, Area & Exact Timestamps) */}
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[var(--text-primary)]">
            Raast &amp; JazzCash Payment Requests (Who, When, IP &amp; Area)
          </h2>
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
                          onClick={() => setReceiptModalUrl(req.receipt_url!)}
                          className="inline-flex items-center gap-1 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-[11px] font-semibold text-sky-400 hover:bg-sky-500/20"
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
                            onClick={() => handleReview(req.id, "reject")}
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

      {/* Separate New Grant Users, Accepted Grants, Complete Gmail Backup Data, Sign-In Logs & Backups */}
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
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
          </div>

          {auditTab !== "backups" && (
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
                              <div className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                                <span>{c.user_email}</span>
                                {edit.is_permanent && (
                                  <span className="rounded-full bg-violet-500/20 px-2 py-0.5 text-[10px] font-bold text-violet-400">
                                    VIP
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
                                    ACCEPTED • {formatRemainingTime(c.active_expires_at)}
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
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={busyId === `loyalty-${c.user_id}`}
                                  onClick={() => handleSaveCustomerLoyalty(c)}
                                  className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-sky-700 disabled:opacity-50"
                                >
                                  {busyId === `loyalty-${c.user_id}` ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : (
                                    <Save className="h-3 w-3" />
                                  )}
                                  Save
                                </button>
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
                                  className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-[11px] font-semibold text-emerald-500 hover:bg-emerald-500/20"
                                >
                                  {isGranted ? "Extend" : "Grant"}
                                </button>
                                {isGranted && (
                                  <button
                                    type="button"
                                    onClick={() => handleRevoke(c.user_id)}
                                    className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2 py-1 text-[11px] font-semibold text-rose-500 hover:bg-rose-500/20"
                                    title="Revoke Grant"
                                  >
                                    Revoke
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
      </div>

      {/* Bottom Split: Active Subscriptions + Manual Grant / Reyat & Raast/JazzCash Receiver Config */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Active Subscriptions + Manual Grant / Reyat */}
        <div className="space-y-4 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 lg:col-span-7">
          <h2 className="text-sm font-bold text-[var(--text-primary)]">
            Active User Licenses &amp; Manual / Reyat Grant
          </h2>

          <form
            ref={manualGrantFormRef}
            onSubmit={handleManualGrant}
            className="grid grid-cols-1 gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3 sm:grid-cols-12 sm:items-end"
          >
            <div className="sm:col-span-4">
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
            <div className="sm:col-span-3">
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
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] font-semibold text-[var(--text-muted)]">
                Reyat PKR (Opt)
              </label>
              <input
                type="number"
                min={0}
                value={manualCustomPkr}
                onChange={(e) => setManualCustomPkr(e.target.value)}
                placeholder="e.g. 3000"
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono text-xs outline-none"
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
            <div className="sm:col-span-12">
              <input
                type="text"
                value={manualGrantNote}
                onChange={(e) => setManualGrantNote(e.target.value)}
                placeholder="Optional note (e.g. Permanent Customer Reyat / Free Bonus Day)"
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] outline-none"
              />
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
                {subscriptions.map((s) => {
                  const expired =
                    new Date(s.expires_at).getTime() <= Date.now();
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
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            expired
                              ? "bg-[var(--milestone-bg)] text-[var(--milestone-fg)]"
                              : "bg-[var(--ok-bg)] text-[var(--ok-fg)]"
                          }`}
                        >
                          {formatRemainingTime(s.expires_at)}
                        </span>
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
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Raast ID & JazzCash Receiver Settings */}
        <form
          onSubmit={handleSavePaymentConfig}
          className="space-y-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 lg:col-span-5"
        >
          <h2 className="text-sm font-bold text-[var(--text-primary)]">
            Raast ID &amp; JazzCash Receiver Settings
          </h2>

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

      {/* Receipt Image Preview Modal */}
      {receiptModalUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs">
          <div className="relative max-h-[90vh] max-w-2xl overflow-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
            <button
              type="button"
              onClick={() => setReceiptModalUrl(null)}
              className="mb-2 ml-auto flex rounded-lg bg-rose-600 p-1.5 text-white"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={receiptModalUrl}
              alt="Payment Receipt"
              className="max-h-[75vh] w-auto rounded-xl object-contain"
            />
          </div>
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
