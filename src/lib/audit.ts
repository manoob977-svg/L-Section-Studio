import { getClientNetworkInfo } from "@/lib/request-geo";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  createSupabaseAdminClient,
  hasServiceRoleKey,
} from "@/lib/supabase/server";

export interface SignInAuditPayload {
  userId: string;
  userEmail: string;
  userName?: string | null;
  authProvider?: string;
  headers?: Headers;
}

/**
 * Records a user's Gmail sign-in event (with IP, area/location, timestamp & device)
 * and updates their cumulative customer_profiles row.
 * Returns true when logged successfully.
 */
export async function recordUserSignInAudit({
  userId,
  userEmail,
  userName,
  authProvider = "google",
  headers,
}: SignInAuditPayload): Promise<boolean> {
  if (!isSupabaseConfigured() || !hasServiceRoleKey() || !userId || !userEmail) {
    return false;
  }

  try {
    const db = createSupabaseAdminClient();
    const net = await getClientNetworkInfo(headers);
    const nowIso = new Date().toISOString();
    const cleanEmail = userEmail.trim().toLowerCase();
    const cleanName = userName?.trim() || cleanEmail.split("@")[0] || "Engineer";

    // Insert immutable sign-in log row
    const { error: logErr } = await db.from("user_sign_in_logs").insert({
      user_id: userId,
      user_email: cleanEmail,
      user_name: cleanName,
      auth_provider: authProvider,
      ip_address: net.ipAddress,
      area_location: net.areaLocation,
      user_agent: net.userAgentSummary,
      signed_in_at: nowIso,
    });
    if (logErr) return false;

    // Upsert cumulative customer profile while preserving Admin loyalty settings
    const { data: existing } = await db
      .from("customer_profiles")
      .select("user_id, sign_in_count")
      .eq("user_id", userId)
      .maybeSingle();

    if (existing) {
      await db
        .from("customer_profiles")
        .update({
          user_email: cleanEmail,
          user_name: cleanName,
          auth_provider: authProvider,
          last_seen_at: nowIso,
          last_ip: net.ipAddress,
          last_area: net.areaLocation,
          sign_in_count: (existing.sign_in_count ?? 0) + 1,
          updated_at: nowIso,
        })
        .eq("user_id", userId);
    } else {
      await db.from("customer_profiles").insert({
        user_id: userId,
        user_email: cleanEmail,
        user_name: cleanName,
        auth_provider: authProvider,
        first_seen_at: nowIso,
        last_seen_at: nowIso,
        last_ip: net.ipAddress,
        last_area: net.areaLocation,
        sign_in_count: 1,
        is_permanent: false,
        discount_percent: 0,
        updated_at: nowIso,
      });
    }
    return true;
  } catch {
    return false;
  }
}

export interface AdminAuditPayload {
  actorEmail: string;
  action: string;
  targetUserEmail?: string | null;
  targetId?: string | null;
  details?: Record<string, unknown>;
  headers?: Headers;
}

/**
 * Appends an immutable record to admin_audit_logs with server-verified IP & area.
 */
export async function recordAdminAuditLog({
  actorEmail,
  action,
  targetUserEmail = null,
  targetId = null,
  details = {},
  headers,
}: AdminAuditPayload): Promise<void> {
  if (!isSupabaseConfigured() || !hasServiceRoleKey()) return;
  try {
    const db = createSupabaseAdminClient();
    const net = await getClientNetworkInfo(headers);
    await db.from("admin_audit_logs").insert({
      actor_email: actorEmail,
      action,
      target_user_email: targetUserEmail,
      target_id: targetId,
      details,
      ip_address: net.ipAddress,
      area_location: net.areaLocation,
      created_at: new Date().toISOString(),
    });
  } catch {
    // ignore if migration 005 has not been applied yet
  }
}
