import { NextRequest, NextResponse } from "next/server";
import { getCurrentAccessContext } from "@/lib/server-access";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ settings: null, offline: true });
  }
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data, error } = await supabase
      .from("user_engineering_settings")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ settings: data ?? null });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch settings.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }
  const ctx = await getCurrentAccessContext();
  if (!ctx.authenticated) {
    return NextResponse.json(
      { error: "Please sign in to save settings." },
      { status: 401 }
    );
  }
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();

    const { data: existing } = await supabase
      .from("user_engineering_settings")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    const { error } = await supabase
      .from("user_engineering_settings")
      .upsert(
        {
          user_id: user.id,
          manning_n_canal:
            body.manning_n_canal !== undefined
              ? body.manning_n_canal
              : (existing?.manning_n_canal ?? 0.022),
          manning_n_drain:
            body.manning_n_drain !== undefined
              ? body.manning_n_drain
              : (existing?.manning_n_drain ?? 0.03),
          cad_theme:
            body.cad_theme !== undefined
              ? body.cad_theme
              : (existing?.cad_theme ?? "light"),
          ui_theme:
            body.ui_theme !== undefined
              ? body.ui_theme
              : (existing?.ui_theme ?? "light"),
          stamp_fields:
            body.stamp_fields !== undefined
              ? body.stamp_fields
              : (existing?.stamp_fields ?? null),
          stamp_layout:
            body.stamp_layout !== undefined
              ? body.stamp_layout
              : (existing?.stamp_layout ?? null),
          field_styles:
            body.field_styles !== undefined
              ? body.field_styles
              : (existing?.field_styles ?? null),
          logo_left_base64:
            body.logo_left_base64 !== undefined
              ? body.logo_left_base64
              : (existing?.logo_left_base64 ?? null),
          logo_right_base64:
            body.logo_right_base64 !== undefined
              ? body.logo_right_base64
              : (existing?.logo_right_base64 ?? null),
        },
        { onConflict: "user_id" }
      );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ saved: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to save settings.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
