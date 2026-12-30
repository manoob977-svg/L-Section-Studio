import { NextRequest, NextResponse } from "next/server";
import { recordAdminAuditLog } from "@/lib/audit";
import {
  getCurrentAccessContext,
  verifyReceiverUpdatePin,
} from "@/lib/server-access";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
  hasServiceRoleKey,
} from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

async function getAdminDbClient() {
  if (hasServiceRoleKey()) {
    return createSupabaseAdminClient();
  }
  return await createSupabaseServerClient();
}

export async function GET() {
  const ctx = await getCurrentAccessContext();
  if (!ctx.authenticated || !ctx.isAdmin) {
    return NextResponse.json({ error: "Forbidden: Admin only" }, { status: 403 });
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      requests: [],
      subscriptions: [],
      paymentConfig: ctx.paymentConfig,
      serviceRoleConfigured: false,
    });
  }

  try {
    const db = await getAdminDbClient();

    const [
      { data: requests, error: reqErr },
      { data: subs },
      { data: cfg },
      profilesRes,
      logsRes,
      backupsRes,
      projectsRes,
      auditRes,
    ] = await Promise.all([
      db
        .from("payment_requests")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200),
      db
        .from("user_subscriptions")
        .select("*")
        .order("expires_at", { ascending: false })
        .limit(200),
      db.from("payment_config").select("*").eq("id", 1).maybeSingle(),
      db
        .from("customer_profiles")
        .select("*")
        .order("last_seen_at", { ascending: false })
        .limit(300),
      db
        .from("user_sign_in_logs")
        .select("*")
        .order("signed_in_at", { ascending: false })
        .limit(250),
      db
        .from("backup_snapshots")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(20),
      db
        .from("l_section_projects")
        .select("id, user_id, title, category, channel_type, begin_rd, finish_rd, updated_at")
        .order("updated_at", { ascending: false })
        .limit(500),
      db
        .from("admin_audit_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200),
    ]);

    if (reqErr) {
      return NextResponse.json({ error: reqErr.message }, { status: 500 });
    }

    // Generate short-lived signed URLs for receipt images
    const enrichedRequests = await Promise.all(
      (requests ?? []).map(async (r) => {
        let receiptUrl: string | null = null;
        if (r.receipt_path) {
          const { data: signed } = await db.storage
            .from("l-section-uploads")
            .createSignedUrl(r.receipt_path, 3600);
          receiptUrl = signed?.signedUrl ?? null;
        }
        return { ...r, receipt_url: receiptUrl };
      })
    );

    // Aggregate customer stats (include auth.users who haven't triggered 004 log yet)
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
          if (!u.email) continue;
          if (!profileMap.has(u.id)) {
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
              updated_at: u.created_at,
            });
          }
        }
      } catch {
        // ignore listUsers fallback failure
      }
    }

    const subByUser = new Map<
      string,
      {
        expires_at: string;
        starts_at: string;
        plan_name: string;
        amount_pkr: number;
        approved_by: string | null;
      }
    >();
    for (const s of subs ?? []) {
      subByUser.set(s.user_id, {
        expires_at: s.expires_at,
        starts_at: s.starts_at,
        plan_name: s.plan_name,
        amount_pkr: Number(s.amount_pkr || 0),
        approved_by: s.approved_by ?? null,
      });
    }

    const payStatsByUser = new Map<
      string,
      {
        count: number;
        approvedPkr: number;
        hasPending: boolean;
        latestStatus: string | null;
        latestTid: string | null;
      }
    >();
    for (const r of requests ?? []) {
      const cur = payStatsByUser.get(r.user_id) ?? {
        count: 0,
        approvedPkr: 0,
        hasPending: false,
        latestStatus: r.status,
        latestTid: r.transaction_id,
      };
      cur.count += 1;
      if (r.status === "pending") cur.hasPending = true;
      if (r.status === "approved") {
        cur.approvedPkr += Number(r.amount_pkr || 0);
      }
      payStatsByUser.set(r.user_id, cur);
    }

    const projStatsByUser = new Map<
      string,
      { count: number; latestTitle: string | null }
    >();
    for (const pr of projectsRes.data ?? []) {
      const cur = projStatsByUser.get(pr.user_id) ?? {
        count: 0,
        latestTitle: pr.title,
      };
      cur.count += 1;
      projStatsByUser.set(pr.user_id, cur);
    }

    const nowMs = Date.now();
    const customers = Array.from(profileMap.values())
      .map((c) => {
        const uid = String(c.user_id);
        const st = payStatsByUser.get(uid);
        const sub = subByUser.get(uid);
        const prj = projStatsByUser.get(uid);
        const subActive = Boolean(
          sub && new Date(sub.expires_at).getTime() > nowMs
        );
        const grantStatus = subActive
          ? "granted"
          : st?.hasPending
            ? "pending_payment"
            : sub
              ? "expired"
              : "new";

        return {
          ...c,
          total_payments_count: st?.count ?? 0,
          total_approved_pkr: st?.approvedPkr ?? 0,
          active_expires_at: sub?.expires_at ?? null,
          active_starts_at: sub?.starts_at ?? null,
          active_plan_name: sub?.plan_name ?? null,
          active_amount_pkr: sub?.amount_pkr ?? null,
          active_approved_by: sub?.approved_by ?? null,
          grant_status: grantStatus,
          projects_count: prj?.count ?? 0,
          latest_project_title: prj?.latestTitle ?? null,
          latest_payment_status: st?.latestStatus ?? null,
          latest_payment_tid: st?.latestTid ?? null,
        };
      })
      .sort(
        (a, b) =>
          new Date(String((b as { last_seen_at?: string }).last_seen_at || 0)).getTime() -
          new Date(String((a as { last_seen_at?: string }).last_seen_at || 0)).getTime()
      );

    const emailByUid = new Map<string, string>();
    for (const [uid, p] of profileMap.entries()) {
      emailByUid.set(uid, String(p.user_email ?? uid));
    }
    const projects = (projectsRes.data ?? []).map((pr) => ({
      ...pr,
      user_email: emailByUid.get(pr.user_id) ?? pr.user_id,
    }));

    // Signed URLs for saved backup snapshots
    const backups = await Promise.all(
      (backupsRes.data ?? []).map(async (b) => {
        let download_xlsx_url: string | null = null;
        let download_json_url: string | null = null;
        if (b.storage_path_xlsx) {
          const { data: s } = await db.storage
            .from("l-section-uploads")
            .createSignedUrl(b.storage_path_xlsx, 3600);
          download_xlsx_url = s?.signedUrl ?? null;
        }
        if (b.storage_path_json) {
          const { data: s } = await db.storage
            .from("l-section-uploads")
            .createSignedUrl(b.storage_path_json, 3600);
          download_json_url = s?.signedUrl ?? null;
        }
        return { ...b, download_xlsx_url, download_json_url };
      })
    );

    return NextResponse.json({
      requests: enrichedRequests,
      subscriptions: subs ?? [],
      customers,
      projects,
      signInLogs: logsRes.data ?? [],
      backups,
      auditLogs: auditRes.error ? [] : (auditRes.data ?? []),
      paymentConfig: cfg ?? ctx.paymentConfig,
      serviceRoleConfigured: hasServiceRoleKey(),
      adminBackupEmail:
        process.env.ADMIN_EMAILS?.split(",")[0]?.trim() || "manoob977@gmail.com",
      resendConfigured: Boolean(process.env.RESEND_API_KEY),
      serverNow: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to load admin console.",
      },
      { status: 500 }
    );
  }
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
    const body = await request.json();
    const action = String(body.action ?? "");
    const db = await getAdminDbClient();
    const reviewer = ctx.userEmail || ctx.userName || "Admin";

    if (action === "approve" || action === "reject") {
      const requestId = String(body.requestId ?? "");
      const adminNote = body.adminNote ? String(body.adminNote) : null;
      if (!requestId) {
        return NextResponse.json(
          { error: "Missing requestId" },
          { status: 400 }
        );
      }

      if (hasServiceRoleKey()) {
        const { data: reqRow, error: fetchErr } = await db
          .from("payment_requests")
          .select("*")
          .eq("id", requestId)
          .single();

        if (fetchErr || !reqRow) {
          return NextResponse.json(
            { error: "Payment request not found." },
            { status: 404 }
          );
        }

        if (reqRow.status !== "pending") {
          return NextResponse.json(
            { error: `Payment request is already ${reqRow.status}.` },
            { status: 409 }
          );
        }

        if (action === "reject") {
          const { error: updErr } = await db
            .from("payment_requests")
            .update({
              status: "rejected",
              admin_note: adminNote,
              reviewed_by: reviewer,
              reviewed_at: new Date().toISOString(),
            })
            .eq("id", requestId);
          if (updErr) throw updErr;
          await recordAdminAuditLog({
            actorEmail: reviewer,
            action: "reject",
            targetUserEmail: reqRow.user_email,
            targetId: requestId,
            details: {
              tid: reqRow.transaction_id,
              amount_pkr: reqRow.amount_pkr,
              reason: adminNote,
            },
            headers: request.headers,
          });
          return NextResponse.json({ status: "rejected" });
        }

        // Approve & activate/extend access
        const { data: existingSub } = await db
          .from("user_subscriptions")
          .select("*")
          .eq("user_id", reqRow.user_id)
          .maybeSingle();

        const nowMs = Date.now();
        const existingExpMs = existingSub?.expires_at
          ? new Date(existingSub.expires_at).getTime()
          : 0;
        const baseMs = existingExpMs > nowMs ? existingExpMs : nowMs;
        const newExp = new Date(
          baseMs + reqRow.duration_days * 24 * 60 * 60 * 1000
        ).toISOString();

        const { error: subErr } = await db.from("user_subscriptions").upsert(
          {
            user_id: reqRow.user_id,
            user_email: reqRow.user_email,
            plan_id: reqRow.plan_id,
            plan_name: `${reqRow.duration_days} Day(s) Access`,
            duration_days: reqRow.duration_days,
            amount_pkr: reqRow.amount_pkr,
            starts_at:
              existingExpMs > nowMs
                ? existingSub.starts_at
                : new Date(nowMs).toISOString(),
            expires_at: newExp,
            approved_by: reviewer,
            updated_at: new Date(nowMs).toISOString(),
          },
          { onConflict: "user_id" }
        );
        if (subErr) throw subErr;

        const { error: reqUpdErr } = await db
          .from("payment_requests")
          .update({
            status: "approved",
            admin_note: adminNote,
            reviewed_by: reviewer,
            reviewed_at: new Date(nowMs).toISOString(),
          })
          .eq("id", requestId);
        if (reqUpdErr) throw reqUpdErr;

        await recordAdminAuditLog({
          actorEmail: reviewer,
          action: "approve",
          targetUserEmail: reqRow.user_email,
          targetId: requestId,
          details: {
            tid: reqRow.transaction_id,
            duration_days: reqRow.duration_days,
            amount_pkr: reqRow.amount_pkr,
            expires_at: newExp,
          },
          headers: request.headers,
        });

        return NextResponse.json({ status: "approved", expiresAt: newExp });
      }

      // Fallback using Postgres security invoker RPC when Admin is logged via Gmail
      const { data: rpcRes, error: rpcErr } = await db.rpc(
        "review_payment_request",
        {
          p_request_id: requestId,
          p_action: action,
          p_admin_note: adminNote,
        }
      );
      if (rpcErr) {
        return NextResponse.json({ error: rpcErr.message }, { status: 500 });
      }
      await recordAdminAuditLog({
        actorEmail: reviewer,
        action,
        targetId: requestId,
        details: { reason: adminNote },
        headers: request.headers,
      });
      return NextResponse.json(rpcRes);
    }

    if (action === "revoke") {
      const userId = String(body.userId ?? "");
      if (!userId) {
        return NextResponse.json({ error: "Missing userId" }, { status: 400 });
      }
      const { data: existingSub } = await db
        .from("user_subscriptions")
        .select("user_email, plan_name")
        .eq("user_id", userId)
        .maybeSingle();
      const { error } = await db
        .from("user_subscriptions")
        .delete()
        .eq("user_id", userId);
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
      await recordAdminAuditLog({
        actorEmail: reviewer,
        action: "revoke",
        targetUserEmail: existingSub?.user_email ?? null,
        targetId: userId,
        details: { revoked_plan: existingSub?.plan_name ?? null },
        headers: request.headers,
      });
      return NextResponse.json({ revoked: true });
    }

    if (action === "block_user" || action === "unblock_user") {
      const userId = String(body.userId ?? "").trim();
      const userEmail = String(body.userEmail ?? "").trim().toLowerCase();
      const userName = body.userName ? String(body.userName).trim() : null;
      const reason = body.reason ? String(body.reason).trim() : null;

      if (!userId || !userEmail) {
        return NextResponse.json(
          { error: "userId and userEmail are required." },
          { status: 400 }
        );
      }

      const isBlocking = action === "block_user";
      const nowIso = new Date().toISOString();

      const { error: blockErr } = await db.from("customer_profiles").upsert(
        {
          user_id: userId,
          user_email: userEmail,
          user_name: userName || userEmail.split("@")[0],
          is_blocked: isBlocking,
          blocked_reason: isBlocking ? reason || "Suspended by Admin" : null,
          blocked_at: isBlocking ? nowIso : null,
          blocked_by: isBlocking ? reviewer : null,
          updated_at: nowIso,
        },
        { onConflict: "user_id" }
      );
      if (blockErr) {
        return NextResponse.json({ error: blockErr.message }, { status: 500 });
      }

      if (isBlocking) {
        await db.from("user_subscriptions").delete().eq("user_id", userId);
      }

      await recordAdminAuditLog({
        actorEmail: reviewer,
        action,
        targetUserEmail: userEmail,
        targetId: userId,
        details: { reason: isBlocking ? reason || "Suspended by Admin" : "Restored" },
        headers: request.headers,
      });

      return NextResponse.json({ blocked: isBlocking });
    }

    if (action === "grant_manual") {
      if (!hasServiceRoleKey()) {
        return NextResponse.json(
          {
            error:
              "Manual email lookup requires SUPABASE_SERVICE_ROLE_KEY in environment variables.",
          },
          { status: 503 }
        );
      }
      const email = String(body.userEmail ?? "").trim().toLowerCase();
      const days = Math.max(1, Math.min(3650, Number(body.durationDays) || 1));
      const hasCustomPkr =
        body.customAmountPkr !== undefined &&
        body.customAmountPkr !== null &&
        String(body.customAmountPkr).trim() !== "";
      const grantNote = body.grantNote ? String(body.grantNote).trim() : "";

      if (!email) {
        return NextResponse.json(
          { error: "User Gmail is required." },
          { status: 400 }
        );
      }

      const { data: listData, error: listErr } =
        await db.auth.admin.listUsers({ perPage: 1000 });
      if (listErr) throw listErr;
      const matched = listData.users.find(
        (u) => u.email?.toLowerCase() === email
      );
      if (!matched) {
        return NextResponse.json(
          {
            error:
              "User has not signed in with this Gmail yet. Ask them to sign in once first.",
          },
          { status: 404 }
        );
      }

      const { data: blockedProf } = await db
        .from("customer_profiles")
        .select("is_blocked")
        .eq("user_id", matched.id)
        .maybeSingle();
      if (blockedProf?.is_blocked) {
        return NextResponse.json(
          { error: "This user is currently blocked. Unblock them before granting access." },
          { status: 403 }
        );
      }

      const planId =
        days === 5
          ? "5_day"
          : days === 3
            ? "3_day"
            : days === 1
              ? "1_day"
              : "loyal";
      const defaultPkr =
        days === 5 ? 20000 : days === 3 ? 12000 : days === 1 ? 5000 : days * 3500;
      const amountPkr = hasCustomPkr
        ? Math.max(0, Math.round(Number(body.customAmountPkr) || 0))
        : defaultPkr;
      const planLabel = grantNote
        ? `${days} Day(s) • ${grantNote}`
        : hasCustomPkr
          ? `${days} Day(s) • Reyat (Rs. ${amountPkr.toLocaleString()})`
          : `${days} Day(s) Access`;

      const nowMs = Date.now();
      const { data: existingSub } = await db
        .from("user_subscriptions")
        .select("starts_at, expires_at")
        .eq("user_id", matched.id)
        .maybeSingle();

      const existingExpMs = existingSub?.expires_at
        ? new Date(existingSub.expires_at).getTime()
        : 0;
      const baseMs = existingExpMs > nowMs ? existingExpMs : nowMs;
      const expiresAt = new Date(
        baseMs + days * 24 * 60 * 60 * 1000
      ).toISOString();

      const { error: subErr } = await db.from("user_subscriptions").upsert(
        {
          user_id: matched.id,
          user_email: matched.email || email,
          plan_id: planId,
          plan_name: planLabel,
          duration_days: days,
          amount_pkr: amountPkr,
          starts_at:
            existingExpMs > nowMs && existingSub?.starts_at
              ? existingSub.starts_at
              : new Date(nowMs).toISOString(),
          expires_at: expiresAt,
          approved_by: reviewer,
          updated_at: new Date(nowMs).toISOString(),
        },
        { onConflict: "user_id" }
      );
      if (subErr) throw subErr;

      await recordAdminAuditLog({
        actorEmail: reviewer,
        action: "grant_manual",
        targetUserEmail: matched.email || email,
        targetId: matched.id,
        details: { duration_days: days, amount_pkr: amountPkr, plan_name: planLabel },
        headers: request.headers,
      });

      return NextResponse.json({ granted: true, expiresAt });
    }

    if (action === "update_customer_loyalty") {
      const userId = String(body.userId ?? "").trim();
      const userEmail = String(body.userEmail ?? "").trim().toLowerCase();
      const userName = body.userName ? String(body.userName).trim() : null;
      const isPermanent = Boolean(body.isPermanent);
      const discountPercent = Math.max(
        0,
        Math.min(100, Math.round(Number(body.discountPercent) || 0))
      );
      const adminNote = body.adminNote ? String(body.adminNote).trim() : null;

      if (!userId || !userEmail) {
        return NextResponse.json(
          { error: "userId and userEmail are required." },
          { status: 400 }
        );
      }

      const { error: profErr } = await db.from("customer_profiles").upsert(
        {
          user_id: userId,
          user_email: userEmail,
          user_name: userName || userEmail.split("@")[0],
          is_permanent: isPermanent,
          discount_percent: discountPercent,
          admin_note: adminNote,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      );
      if (profErr) {
        return NextResponse.json({ error: profErr.message }, { status: 500 });
      }

      await recordAdminAuditLog({
        actorEmail: reviewer,
        action: "update_customer_loyalty",
        targetUserEmail: userEmail,
        targetId: userId,
        details: {
          is_permanent: isPermanent,
          discount_percent: discountPercent,
          admin_note: adminNote,
        },
        headers: request.headers,
      });

      return NextResponse.json({ updated: true });
    }

    if (action === "update_payment_config") {
      const confirmChange = Boolean(body.confirmChange);
      const adminPin = String(body.adminPin ?? "");
      if (!confirmChange || !verifyReceiverUpdatePin(adminPin)) {
        return NextResponse.json(
          {
            error:
              "Confirmation and valid Admin Password / Receiver PIN are required to modify receiver accounts.",
          },
          { status: 403 }
        );
      }

      const { data: prevCfg } = await db
        .from("payment_config")
        .select("raast_id, raast_title, jazzcash_number, jazzcash_title")
        .eq("id", 1)
        .maybeSingle();

      const nextCfg = {
        id: 1,
        raast_id: String(body.raast_id ?? "").trim(),
        raast_title: String(body.raast_title ?? "").trim(),
        jazzcash_number: String(body.jazzcash_number ?? "").trim(),
        jazzcash_title: String(body.jazzcash_title ?? "").trim(),
        instructions: String(body.instructions ?? "").trim(),
        updated_at: new Date().toISOString(),
      };

      const { error } = await db
        .from("payment_config")
        .upsert(nextCfg, { onConflict: "id" });
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      await recordAdminAuditLog({
        actorEmail: reviewer,
        action: "update_payment_config",
        targetId: "payment_config:1",
        details: {
          previous: prevCfg ?? null,
          updated: {
            raast_id: nextCfg.raast_id,
            raast_title: nextCfg.raast_title,
            jazzcash_number: nextCfg.jazzcash_number,
            jazzcash_title: nextCfg.jazzcash_title,
          },
        },
        headers: request.headers,
      });

      return NextResponse.json({ updated: true });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Admin action failed.",
      },
      { status: 500 }
    );
  }
}
