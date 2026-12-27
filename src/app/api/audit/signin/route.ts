import { NextRequest, NextResponse } from "next/server";
import { recordUserSignInAudit } from "@/lib/audit";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: false });
  }
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || !user.email) {
      return NextResponse.json({ ok: false }, { status: 401 });
    }

    const provider =
      typeof user.app_metadata?.provider === "string"
        ? user.app_metadata.provider
        : "email";

    await recordUserSignInAudit({
      userId: user.id,
      userEmail: user.email,
      userName: user.user_metadata?.full_name || user.email.split("@")[0],
      authProvider: provider,
      headers: request.headers,
    });

    const res = NextResponse.json({ ok: true });
    res.cookies.set("als_signin_logged", user.id, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 30,
    });
    return res;
  } catch {
    return NextResponse.json({ ok: false });
  }
}
