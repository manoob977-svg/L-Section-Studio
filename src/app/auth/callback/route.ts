import { NextResponse } from "next/server";
import { recordUserSignInAudit } from "@/lib/audit";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/dashboard";

  if (code && isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        const user = data?.user;
        const response = NextResponse.redirect(`${origin}${next}`);
        // Clear any leftover local admin cookie so Gmail sign-in uses its real customer/admin role
        response.cookies.set("als_admin_token", "", {
          httpOnly: true,
          sameSite: "lax",
          path: "/",
          maxAge: 0,
        });
        if (user && user.email) {
          await recordUserSignInAudit({
            userId: user.id,
            userEmail: user.email,
            userName: user.user_metadata?.full_name || user.email.split("@")[0],
            authProvider:
              typeof user.app_metadata?.provider === "string"
                ? user.app_metadata.provider
                : "google",
            headers: request.headers,
          });
          response.cookies.set("als_signin_logged", user.id, {
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
            path: "/",
            maxAge: 60 * 30,
          });
        }
        return response;
      }
    } catch {
      // Fall through to login error redirect
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
