import crypto from "crypto";
import { cookies } from "next/headers";
import { DEFAULT_PAYMENT_CONFIG } from "@/lib/plans";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
  hasServiceRoleKey,
} from "@/lib/supabase/server";
import type {
  AccessStatusResponse,
  PaymentConfig,
  PaymentRequestRecord,
} from "@/types/l-section";

export const ADMIN_COOKIE_NAME = "als_admin_token";

function getAdminSigningSecret(): string {
  return (
    process.env.ADMIN_COOKIE_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "als-local-dev-secret-change-in-prod"
  );
}

export function createSignedAdminToken(username: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      u: username,
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    })
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getAdminSigningSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySignedAdminToken(token: string | undefined): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = crypto
    .createHmac("sha256", getAdminSigningSecret())
    .update(payload)
    .digest("base64url");
  try {
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { u?: string; exp?: number };
    if (!parsed.u || !parsed.exp || Date.now() > parsed.exp) return null;
    return parsed.u;
  } catch {
    return null;
  }
}

export function isEnvAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const raw = process.env.ADMIN_EMAILS || "";
  const list = raw
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return list.includes(email.trim().toLowerCase());
}

function timingSafeMatch(a: string, b: string): boolean {
  const digestA = crypto.createHash("sha256").update(a, "utf8").digest();
  const digestB = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

export function verifyAdminCredentials(
  username: string,
  password: string
): boolean {
  const expectedUser = process.env.ADMIN_USERNAME || "Admin";
  const expectedPass = process.env.ADMIN_PASSWORD || "123";
  const userOk = timingSafeMatch(
    username.trim().toLowerCase(),
    expectedUser.trim().toLowerCase()
  );
  const passOk = timingSafeMatch(password, expectedPass);
  return userOk && passOk;
}

export function verifyReceiverUpdatePin(pinOrPassword: string): boolean {
  const expected =
    process.env.ADMIN_RECEIVER_PIN || process.env.ADMIN_PASSWORD || "123";
  if (!pinOrPassword) return false;
  return timingSafeMatch(pinOrPassword, expected);
}

export async function getCurrentAccessContext(): Promise<AccessStatusResponse> {
  const cookieStore = await cookies();
  const adminToken = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const cookieAdminUser = verifySignedAdminToken(adminToken);

  const fallbackPaymentConfig: PaymentConfig = {
    raast_id: process.env.RAAST_ID || DEFAULT_PAYMENT_CONFIG.raast_id,
    raast_title: process.env.RAAST_TITLE || DEFAULT_PAYMENT_CONFIG.raast_title,
    jazzcash_number:
      process.env.JAZZCASH_NUMBER || DEFAULT_PAYMENT_CONFIG.jazzcash_number,
    jazzcash_title:
      process.env.JAZZCASH_TITLE || DEFAULT_PAYMENT_CONFIG.jazzcash_title,
    instructions: DEFAULT_PAYMENT_CONFIG.instructions,
  };

  if (cookieAdminUser) {
    let paymentConfig = fallbackPaymentConfig;
    if (isSupabaseConfigured() && hasServiceRoleKey()) {
      try {
        const adminDb = createSupabaseAdminClient();
        const { data: cfg } = await adminDb
          .from("payment_config")
          .select("*")
          .eq("id", 1)
          .maybeSingle();
        if (cfg) paymentConfig = cfg as PaymentConfig;
      } catch {
        // ignore if table not yet created
      }
    }
    return {
      authenticated: true,
      isAdmin: true,
      hasActiveAccess: true,
      userEmail: process.env.ADMIN_EMAILS?.split(",")[0]?.trim() || "admin@local",
      userName: cookieAdminUser,
      subscription: null,
      latestRequest: null,
      paymentConfig,
      serverNow: new Date().toISOString(),
    };
  }

  if (!isSupabaseConfigured()) {
    return {
      authenticated: false,
      isAdmin: false,
      hasActiveAccess: false,
      userEmail: null,
      userName: null,
      subscription: null,
      latestRequest: null,
      paymentConfig: fallbackPaymentConfig,
      serverNow: new Date().toISOString(),
    };
  }

  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return {
        authenticated: false,
        isAdmin: false,
        hasActiveAccess: false,
        userEmail: null,
        userName: null,
        subscription: null,
        latestRequest: null,
        paymentConfig: fallbackPaymentConfig,
        serverNow: new Date().toISOString(),
      };
    }

    const dbClient = hasServiceRoleKey()
      ? createSupabaseAdminClient()
      : supabase;

    // Check admin via env OR admin_users table
    let isAdmin = isEnvAdminEmail(user.email);
    if (!isAdmin && user.email) {
      const { data: adminRow } = await dbClient
        .from("admin_users")
        .select("email")
        .ilike("email", user.email)
        .maybeSingle();
      if (adminRow) isAdmin = true;
    }

    // Fetch payment config
    let paymentConfig = fallbackPaymentConfig;
    const { data: cfgRow } = await dbClient
      .from("payment_config")
      .select("*")
      .eq("id", 1)
      .maybeSingle();
    if (cfgRow) {
      paymentConfig = cfgRow as PaymentConfig;
    }

    // Fetch subscription
    const { data: subRow } = await dbClient
      .from("user_subscriptions")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    const activeSub =
      subRow && new Date(subRow.expires_at).getTime() > Date.now()
        ? {
            plan_id: subRow.plan_id,
            plan_name: subRow.plan_name,
            duration_days: subRow.duration_days,
            amount_pkr: subRow.amount_pkr,
            starts_at: subRow.starts_at,
            expires_at: subRow.expires_at,
          }
        : null;

    // Fetch latest payment request + customer loyalty/block profile
    const [{ data: reqRows }, profileRes] = await Promise.all([
      dbClient
        .from("payment_requests")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1),
      dbClient
        .from("customer_profiles")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle(),
    ]);

    const profileRow = profileRes.data as
      | {
          is_permanent?: boolean;
          discount_percent?: number;
          admin_note?: string | null;
          is_blocked?: boolean;
          blocked_reason?: string | null;
        }
      | null;
    const isBlocked = Boolean(profileRow?.is_blocked) && !isAdmin;

    const latestRequest =
      reqRows && reqRows.length > 0
        ? (reqRows[0] as PaymentRequestRecord)
        : null;

    return {
      authenticated: true,
      isAdmin,
      hasActiveAccess: !isBlocked && (isAdmin || Boolean(activeSub)),
      isBlocked,
      blockedReason: profileRow?.blocked_reason ?? null,
      userEmail: user.email || null,
      userName:
        user.user_metadata?.full_name ||
        user.email?.split("@")[0] ||
        "Engineer",
      loyalty: profileRow
        ? {
            is_permanent: Boolean(profileRow.is_permanent),
            discount_percent: Number(profileRow.discount_percent ?? 0),
            admin_note: profileRow.admin_note ?? null,
          }
        : null,
      subscription: isBlocked ? null : activeSub,
      latestRequest,
      paymentConfig,
      serverNow: new Date().toISOString(),
    };
  } catch {
    return {
      authenticated: false,
      isAdmin: false,
      hasActiveAccess: false,
      userEmail: null,
      userName: null,
      subscription: null,
      latestRequest: null,
      paymentConfig: fallbackPaymentConfig,
      serverNow: new Date().toISOString(),
    };
  }
}
