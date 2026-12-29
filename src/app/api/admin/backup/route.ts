import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { recordAdminAuditLog } from "@/lib/audit";
import { getCurrentAccessContext } from "@/lib/server-access";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
  hasServiceRoleKey,
} from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

async function collectBackupDataset() {
  const db = hasServiceRoleKey()
    ? createSupabaseAdminClient()
    : await createSupabaseServerClient();

  const [profilesRes, logsRes, reqRes, subsRes, cfgRes, projectsRes] =
    await Promise.all([
      db
        .from("customer_profiles")
        .select("*")
        .order("last_seen_at", { ascending: false })
        .limit(2000),
      db
        .from("user_sign_in_logs")
        .select("*")
        .order("signed_in_at", { ascending: false })
        .limit(3000),
      db
        .from("payment_requests")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(2000),
      db
        .from("user_subscriptions")
        .select("*")
        .order("expires_at", { ascending: false })
        .limit(2000),
      db.from("payment_config").select("*").eq("id", 1).maybeSingle(),
      db
        .from("l_section_projects")
        .select(
          "id, user_id, title, category, channel_type, begin_rd, finish_rd, manning_n, updated_at, created_at"
        )
        .order("updated_at", { ascending: false })
        .limit(2000),
    ]);

  // Merge auth.users so nobody is missing even if they logged in pre-004
  const profileMap = new Map<string, Record<string, unknown>>();
  for (const p of profilesRes.data ?? []) {
    profileMap.set(p.user_id, { ...p });
  }
  if (hasServiceRoleKey()) {
    try {
      const { data: authUsersData } = await db.auth.admin.listUsers({
        perPage: 1000,
      });
      for (const u of authUsersData?.users ?? []) {
        if (!u.email || profileMap.has(u.id)) continue;
        profileMap.set(u.id, {
          user_id: u.id,
          user_email: u.email.toLowerCase(),
          user_name:
            u.user_metadata?.full_name || u.email.split("@")[0] || "User",
          auth_provider:
            typeof u.app_metadata?.provider === "string"
              ? u.app_metadata.provider
              : "google",
          first_seen_at: u.created_at,
          last_seen_at: u.last_sign_in_at || u.created_at,
          last_ip: null,
          last_area: null,
          sign_in_count: u.last_sign_in_at ? 1 : 0,
          is_permanent: false,
          discount_percent: 0,
          admin_note: null,
        });
      }
    } catch {
      // ignore
    }
  }

  const customersList = Array.from(profileMap.values());
  const emailMap = new Map<string, string>();
  for (const c of customersList) {
    emailMap.set(String(c.user_id), String(c.user_email ?? ""));
  }
  const projects = (projectsRes.data ?? []).map((pr) => ({
    ...pr,
    user_email: emailMap.get(pr.user_id) ?? pr.user_id,
  }));

  return {
    db,
    customers: customersList,
    signInLogs: logsRes.data ?? [],
    payments: reqRes.data ?? [],
    subscriptions: subsRes.data ?? [],
    projects,
    paymentConfig: cfgRes.data ?? null,
  };
}

function styleHeaderRow(row: ExcelJS.Row) {
  row.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF0F766E" },
    };
    cell.alignment = { vertical: "middle", horizontal: "left" };
    cell.border = {
      bottom: { style: "thin", color: { argb: "FFCBD5E1" } },
    };
  });
  row.height = 24;
}

async function buildBackupWorkbookBuffer(data: {
  customers: Array<Record<string, unknown>>;
  signInLogs: Array<Record<string, unknown>>;
  payments: Array<Record<string, unknown>>;
  subscriptions: Array<Record<string, unknown>>;
  projects: Array<Record<string, unknown>>;
}): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Auto L-Section Studio";
  wb.created = new Date();

  // Sheet 1: Customers & Loyalty
  const wsCust = wb.addWorksheet("Customers & Loyalty");
  wsCust.columns = [
    { header: "Gmail", key: "email", width: 32 },
    { header: "Name", key: "name", width: 22 },
    { header: "Provider", key: "provider", width: 12 },
    { header: "First Sign-In", key: "first_seen", width: 22 },
    { header: "Last Sign-In", key: "last_seen", width: 22 },
    { header: "Sign-Ins", key: "count", width: 10 },
    { header: "Last IP", key: "ip", width: 18 },
    { header: "Last Area / Location", key: "area", width: 26 },
    { header: "Permanent VIP", key: "perm", width: 14 },
    { header: "Reyat %", key: "disc", width: 10 },
    { header: "Admin Note", key: "note", width: 30 },
  ];
  styleHeaderRow(wsCust.getRow(1));
  for (const c of data.customers) {
    wsCust.addRow({
      email: c.user_email ?? "",
      name: c.user_name ?? "",
      provider: c.auth_provider ?? "",
      first_seen: c.first_seen_at
        ? new Date(String(c.first_seen_at)).toLocaleString()
        : "",
      last_seen: c.last_seen_at
        ? new Date(String(c.last_seen_at)).toLocaleString()
        : "",
      count: Number(c.sign_in_count ?? 0),
      ip: c.last_ip ?? "",
      area: c.last_area ?? "",
      perm: c.is_permanent ? "YES (PERMANENT)" : "NO",
      disc: `${Number(c.discount_percent ?? 0)}%`,
      note: c.admin_note ?? "",
    });
  }

  // Sheet 2: Sign-In Audit Logs
  const wsLogs = wb.addWorksheet("Sign-In Audit Logs");
  wsLogs.columns = [
    { header: "Date & Time", key: "time", width: 24 },
    { header: "Gmail", key: "email", width: 32 },
    { header: "Name", key: "name", width: 22 },
    { header: "Provider", key: "provider", width: 12 },
    { header: "IP Address", key: "ip", width: 18 },
    { header: "Area / Location", key: "area", width: 28 },
    { header: "Device / Browser", key: "ua", width: 24 },
  ];
  styleHeaderRow(wsLogs.getRow(1));
  for (const l of data.signInLogs) {
    wsLogs.addRow({
      time: l.signed_in_at
        ? new Date(String(l.signed_in_at)).toLocaleString()
        : "",
      email: l.user_email ?? "",
      name: l.user_name ?? "",
      provider: l.auth_provider ?? "",
      ip: l.ip_address ?? "",
      area: l.area_location ?? "",
      ua: l.user_agent ?? "",
    });
  }

  // Sheet 3: Payment History
  const wsPay = wb.addWorksheet("Payment History");
  wsPay.columns = [
    { header: "Submitted At", key: "created", width: 24 },
    { header: "Gmail", key: "email", width: 30 },
    { header: "Name", key: "name", width: 20 },
    { header: "Days", key: "days", width: 8 },
    { header: "Amount (PKR)", key: "amount", width: 14 },
    { header: "Reyat %", key: "disc", width: 10 },
    { header: "Method", key: "method", width: 12 },
    { header: "Sender Account", key: "sender", width: 20 },
    { header: "Transaction ID (TID)", key: "tid", width: 22 },
    { header: "IP Address", key: "ip", width: 18 },
    { header: "Area / Location", key: "area", width: 26 },
    { header: "Status", key: "status", width: 12 },
    { header: "Reviewed By", key: "rev_by", width: 24 },
    { header: "Reviewed At", key: "rev_at", width: 24 },
    { header: "Note", key: "note", width: 26 },
  ];
  styleHeaderRow(wsPay.getRow(1));
  for (const p of data.payments) {
    wsPay.addRow({
      created: p.created_at
        ? new Date(String(p.created_at)).toLocaleString()
        : "",
      email: p.user_email ?? "",
      name: p.user_name ?? "",
      days: Number(p.duration_days ?? 0),
      amount: Number(p.amount_pkr ?? 0),
      disc: `${Number(p.discount_percent ?? 0)}%`,
      method: String(p.payment_method ?? "").toUpperCase(),
      sender: p.sender_account ?? "",
      tid: p.transaction_id ?? "",
      ip: p.ip_address ?? "",
      area: p.area_location ?? "",
      status: String(p.status ?? "").toUpperCase(),
      rev_by: p.reviewed_by ?? "",
      rev_at: p.reviewed_at
        ? new Date(String(p.reviewed_at)).toLocaleString()
        : "",
      note: p.admin_note ?? "",
    });
  }

  // Sheet 4: Active Licenses
  const wsSubs = wb.addWorksheet("Active Licenses");
  wsSubs.columns = [
    { header: "Gmail", key: "email", width: 32 },
    { header: "Plan", key: "plan", width: 28 },
    { header: "Days", key: "days", width: 10 },
    { header: "Amount (PKR)", key: "amount", width: 14 },
    { header: "Starts At", key: "starts", width: 24 },
    { header: "Expires At", key: "expires", width: 24 },
    { header: "Approved By", key: "approved", width: 26 },
  ];
  styleHeaderRow(wsSubs.getRow(1));
  for (const s of data.subscriptions) {
    wsSubs.addRow({
      email: s.user_email ?? "",
      plan: s.plan_name ?? "",
      days: Number(s.duration_days ?? 0),
      amount: Number(s.amount_pkr ?? 0),
      starts: s.starts_at
        ? new Date(String(s.starts_at)).toLocaleString()
        : "",
      expires: s.expires_at
        ? new Date(String(s.expires_at)).toLocaleString()
        : "",
      approved: s.approved_by ?? "",
    });
  }

  // Sheet 5: Saved Engineering Projects
  const wsProj = wb.addWorksheet("Saved Projects");
  wsProj.columns = [
    { header: "Gmail", key: "email", width: 32 },
    { header: "Project Title", key: "title", width: 34 },
    { header: "Category", key: "category", width: 16 },
    { header: "Channel Type", key: "channel", width: 18 },
    { header: "Begin RD", key: "begin_rd", width: 12 },
    { header: "Finish RD", key: "finish_rd", width: 12 },
    { header: "Manning n", key: "manning", width: 12 },
    { header: "Last Updated", key: "updated", width: 24 },
  ];
  styleHeaderRow(wsProj.getRow(1));
  for (const pr of data.projects) {
    wsProj.addRow({
      email: pr.user_email ?? "",
      title: pr.title ?? "",
      category: pr.category ?? "",
      channel: pr.channel_type ?? "",
      begin_rd: Number(pr.begin_rd ?? 0),
      finish_rd: Number(pr.finish_rd ?? 0),
      manning: Number(pr.manning_n ?? 0.03),
      updated: pr.updated_at
        ? new Date(String(pr.updated_at)).toLocaleString()
        : "",
    });
  }

  const ab = await wb.xlsx.writeBuffer();
  return Buffer.from(ab);
}

function buildTextSummaryForGmail(data: {
  customers: Array<Record<string, unknown>>;
  signInLogs: Array<Record<string, unknown>>;
  payments: Array<Record<string, unknown>>;
  totalRevenuePkr: number;
}): string {
  const lines: string[] = [
    `Auto L-Section Studio — Backup Summary (${new Date().toLocaleString()})`,
    `Total Users: ${data.customers.length} | Total Sign-In Logs: ${data.signInLogs.length} | Total Payments: ${data.payments.length} | Approved Revenue: PKR ${data.totalRevenuePkr.toLocaleString()}`,
    "",
    "--- RECENT CUSTOMERS (GMAIL | LAST SEEN | IP | AREA | VIP/REYAT) ---",
  ];
  for (const c of data.customers.slice(0, 25)) {
    const perm = c.is_permanent ? " [PERMANENT VIP]" : "";
    const disc = Number(c.discount_percent ?? 0) > 0 ? ` [${c.discount_percent}% REYAT]` : "";
    lines.push(
      `• ${c.user_email} | ${c.last_seen_at ? new Date(String(c.last_seen_at)).toLocaleString() : "-"} | IP: ${c.last_ip || "-"} | Area: ${c.last_area || "-"}${perm}${disc}`
    );
  }
  lines.push("", "--- RECENT PAYMENTS (GMAIL | PKR | TID | IP | AREA | STATUS | TIME) ---");
  for (const p of data.payments.slice(0, 25)) {
    lines.push(
      `• ${p.user_email} | PKR ${Number(p.amount_pkr || 0).toLocaleString()} (${p.payment_method}) | TID: ${p.transaction_id} | IP: ${p.ip_address || "-"} | Area: ${p.area_location || "-"} | ${String(p.status).toUpperCase()} | ${p.created_at ? new Date(String(p.created_at)).toLocaleString() : "-"}`
    );
  }
  return lines.join("\n");
}

export async function POST(request: NextRequest) {
  const ctx = await getCurrentAccessContext();
  if (!ctx.authenticated || !ctx.isAdmin) {
    return NextResponse.json({ error: "Forbidden: Admin only" }, { status: 403 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  try {
    const body = await request.json().catch(() => ({}));
    const defaultGmail =
      process.env.ADMIN_EMAILS?.split(",")[0]?.trim() || "manoob977@gmail.com";
    const targetEmail = String(body.targetEmail || defaultGmail).trim();
    const sendEmail = Boolean(body.sendEmail);

    const {
      db,
      customers,
      signInLogs,
      payments,
      subscriptions,
      projects,
      paymentConfig,
    } = await collectBackupDataset();

    const totalRevenuePkr = payments
      .filter((p) => p.status === "approved")
      .reduce((acc, p) => acc + Number(p.amount_pkr || 0), 0);

    const xlsxBuf = await buildBackupWorkbookBuffer({
      customers,
      signInLogs,
      payments,
      subscriptions,
      projects,
    });

    const jsonPayload = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        exportedBy: ctx.userEmail || ctx.userName || "Admin",
        summary: {
          customersCount: customers.length,
          signInLogsCount: signInLogs.length,
          paymentsCount: payments.length,
          activeSubscriptionsCount: subscriptions.length,
          projectsCount: projects.length,
          approvedRevenuePkr: totalRevenuePkr,
        },
        paymentConfig,
        customers,
        signInLogs,
        payments,
        subscriptions,
        projects,
      },
      null,
      2
    );

    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const fileNameXlsx = `LSection_Backup_${stamp}.xlsx`;
    const fileNameJson = `LSection_Backup_${stamp}.json`;

    let storagePathXlsx: string | null = null;
    let storagePathJson: string | null = null;

    if (hasServiceRoleKey()) {
      const pathX = `backups/${fileNameXlsx}`;
      const pathJ = `backups/${fileNameJson}`;
      const [upX, upJ] = await Promise.all([
        db.storage.from("l-section-uploads").upload(pathX, xlsxBuf, {
          contentType:
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          upsert: true,
        }),
        db.storage
          .from("l-section-uploads")
          .upload(pathJ, Buffer.from(jsonPayload, "utf8"), {
            contentType: "application/json",
            upsert: true,
          }),
      ]);
      if (!upX.error) storagePathXlsx = pathX;
      if (!upJ.error) storagePathJson = pathJ;
    }

    let emailStatus = "cloud_and_download";
    let emailError: string | null = null;
    const resendKey = process.env.RESEND_API_KEY;
    if (sendEmail && resendKey && targetEmail) {
      const summaryText = buildTextSummaryForGmail({
        customers,
        signInLogs,
        payments,
        totalRevenuePkr,
      });
      try {
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from:
              process.env.BACKUP_FROM_EMAIL ||
              "Auto L-Section Studio <onboarding@resend.dev>",
            to: [targetEmail],
            subject: `Auto L-Section Studio Backup (${new Date().toLocaleDateString()})`,
            text: summaryText,
            attachments: [
              {
                filename: fileNameXlsx,
                content: xlsxBuf.toString("base64"),
              },
              {
                filename: fileNameJson,
                content: Buffer.from(jsonPayload, "utf8").toString("base64"),
              },
            ],
          }),
        });
        if (res.ok) {
          emailStatus = "emailed_automatically";
        } else {
          const errJson = await res.text();
          emailStatus = "gmail_draft_ready";
          emailError = errJson;
        }
      } catch (err) {
        emailStatus = "gmail_draft_ready";
        emailError = err instanceof Error ? err.message : "Email send failed";
      }
    } else if (sendEmail) {
      emailStatus = "gmail_draft_ready";
    }

    // Save backup log entry
    try {
      await db.from("backup_snapshots").insert({
        created_by: ctx.userEmail || ctx.userName || "Admin",
        storage_path_xlsx: storagePathXlsx,
        storage_path_json: storagePathJson,
        emailed_to: targetEmail,
        email_status: emailStatus,
        users_count: customers.length,
        signins_count: signInLogs.length,
        payments_count: payments.length,
        total_revenue_pkr: totalRevenuePkr,
      });
    } catch {
      // ignore if 004 not run yet
    }

    const summaryBody = buildTextSummaryForGmail({
      customers,
      signInLogs,
      payments,
      totalRevenuePkr,
    });
    const subject = `Auto L-Section Studio Backup - ${new Date().toLocaleDateString()}`;
    const gmailComposeUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
      targetEmail
    )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(
      summaryBody.slice(0, 1600)
    )}`;

    await recordAdminAuditLog({
      actorEmail: ctx.userEmail || ctx.userName || "Admin",
      action: "backup_export",
      targetUserEmail: targetEmail || null,
      details: {
        email_status: emailStatus,
        users_count: customers.length,
        payments_count: payments.length,
        total_revenue_pkr: totalRevenuePkr,
      },
      headers: request.headers,
    });

    return NextResponse.json({
      ok: true,
      fileNameXlsx,
      fileNameJson,
      xlsxBase64: xlsxBuf.toString("base64"),
      jsonBase64: Buffer.from(jsonPayload, "utf8").toString("base64"),
      storagePathXlsx,
      storagePathJson,
      emailStatus,
      emailError,
      gmailComposeUrl,
      counts: {
        customers: customers.length,
        signInLogs: signInLogs.length,
        payments: payments.length,
        totalRevenuePkr,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Backup generation failed.",
      },
      { status: 500 }
    );
  }
}
