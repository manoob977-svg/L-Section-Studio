import { NextRequest, NextResponse } from "next/server";
import { recordUserSignInAudit } from "@/lib/audit";
import { getCurrentAccessContext } from "@/lib/server-access";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
  hasServiceRoleKey,
} from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const ctx = await getCurrentAccessContext();

  // Record session sign-in once per 30-min cookie window, OR refresh if last_ip is missing/loopback
  let newlyLoggedUserId: string | null = null;
  if (ctx.authenticated && isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const loggedCookie = request.cookies.get("als_signin_logged")?.value;

      let needsIpRefresh = loggedCookie !== user?.id;
      if (user && !needsIpRefresh && hasServiceRoleKey()) {
        const db = createSupabaseAdminClient();
        const { data: prof } = await db
          .from("customer_profiles")
          .select("last_ip")
          .eq("user_id", user.id)
          .maybeSingle();
        if (
          !prof?.last_ip ||
          prof.last_ip === "::1" ||
          prof.last_ip === "127.0.0.1"
        ) {
          needsIpRefresh = true;
        }
      }

      if (user && user.email && needsIpRefresh) {
        const logged = await recordUserSignInAudit({
          userId: user.id,
          userEmail: user.email,
          userName:
            user.user_metadata?.full_name || user.email.split("@")[0] || "Engineer",
          authProvider:
            typeof user.app_metadata?.provider === "string"
              ? user.app_metadata.provider
              : "google",
          headers: request.headers,
        });
        if (logged) {
          newlyLoggedUserId = user.id;
        }
      }
    } catch {
      // ignore audit failure
    }
  }

  const res = NextResponse.json(ctx);
  if (newlyLoggedUserId) {
    res.cookies.set("als_signin_logged", newlyLoggedUserId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 30,
    });
  }
  return res;
}
