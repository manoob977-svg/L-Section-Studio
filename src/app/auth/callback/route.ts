import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";

const PUBLIC_PRODUCTION_ORIGIN = "https://l-section-studio.vercel.app";

function resolveSafeRedirectOrigin(request: Request, fallbackOrigin: string): string {
  if (process.env.NODE_ENV === "development") {
    return fallbackOrigin;
  }
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const forwardedProto =
    request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
  const host = forwardedHost || new URL(request.url).hostname;

  const envSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "");
  const safeProdOrigin =
    envSiteUrl && !envSiteUrl.includes("-projects.vercel.app")
      ? envSiteUrl
      : PUBLIC_PRODUCTION_ORIGIN;

  if (host.endsWith(".vercel.app") && host !== "l-section-studio.vercel.app") {
    return safeProdOrigin;
  }
  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }
  return fallbackOrigin;
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const rawNext = searchParams.get("next") ?? "/dashboard";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/dashboard";
  const redirectOrigin = resolveSafeRedirectOrigin(request, origin);

  if (code && isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        const response = NextResponse.redirect(`${redirectOrigin}${next}`);
        // Clear any leftover local admin cookie so Gmail sign-in uses its real customer/admin role
        response.cookies.set("als_admin_token", "", {
          httpOnly: true,
          sameSite: "lax",
          path: "/",
          maxAge: 0,
        });
        return response;
      }
    } catch {
      // Fall through to login error redirect
    }
  }

  return NextResponse.redirect(`${redirectOrigin}/login?error=auth_callback_failed`);
}
