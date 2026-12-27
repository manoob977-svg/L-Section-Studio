import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentAccessContext } from "@/lib/server-access";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";

const SaveUnifiedProjectSchema = z.object({
  projectId: z.string().uuid().nullable().optional(),
  title: z.string().min(1),
  category: z
    .enum([
      "new-canal",
      "revised-canal",
      "new-drain",
      "revised-drain",
      "interval-calc",
    ])
    .optional()
    .default("new-canal"),
  channel_type: z.string().optional().default("Distributary"),
  begin_rd: z.coerce.number().optional().default(0),
  finish_rd: z.coerce.number().optional().default(0),
  default_interval: z.coerce.number().positive().optional().default(250),
  manning_n: z.coerce.number().positive().optional().default(0.03),
  source_type: z
    .enum(["manual", "ocr_pdf", "ocr_image", "excel_import", "interval_calc"])
    .optional()
    .default("manual"),
  source_file_path: z.string().nullable().optional(),
  drawing_rows: z.array(z.record(z.unknown())).optional().default([]),
  stamp_config: z.record(z.unknown()).nullable().optional(),
  reaches: z
    .array(
      z.object({
        reach_no: z.coerce.number().int().positive(),
        from_rd: z.coerce.number(),
        to_rd: z.coerce.number(),
        q_cusecs: z.coerce.number(),
        bed_level: z.coerce.number(),
        slope_per_1000ft: z.coerce.number(),
        bed_width: z.coerce.number(),
        fsd: z.coerce.number(),
        free_board: z.coerce.number(),
        bank_width: z.string(),
        side_slope: z.string(),
        confidence_score: z.number().min(0).max(1).nullable().optional(),
        sort_order: z.coerce.number().int().positive(),
      })
    )
    .optional()
    .default([]),
  snapshot_rows: z.array(z.record(z.unknown())).nullable().optional(),
});

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ projects: [], offline: true });
  }
  const ctx = await getCurrentAccessContext();
  if (!ctx.authenticated) {
    return NextResponse.json(
      { error: "Sign in required to load cloud projects." },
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

    const { data, error } = await supabase
      .from("l_section_projects")
      .select("*, l_section_reaches(*)")
      .order("updated_at", { ascending: false })
      .order("sort_order", {
        referencedTable: "l_section_reaches",
        ascending: true,
      });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ projects: data ?? [] });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch projects.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured in environment variables." },
      { status: 503 }
    );
  }
  const ctx = await getCurrentAccessContext();
  if (!ctx.authenticated) {
    return NextResponse.json(
      { error: "Sign in required to save projects." },
      { status: 401 }
    );
  }
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { error: "Sign in with Gmail/Email in Supabase to save to Cloud." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = SaveUnifiedProjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid project payload", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const cat = parsed.data.category;
    if ((cat.includes("canal") || cat.includes("drain")) && !ctx.hasActiveAccess) {
      return NextResponse.json(
        { error: "Active paid plan required to save Canal & Drain L-Section projects." },
        { status: 403 }
      );
    }

    const p = parsed.data;
    const { data: projectId, error } = await supabase.rpc(
      "save_unified_l_section_project",
      {
        p_project_id: p.projectId ?? null,
        p_title: p.title,
        p_category: p.category,
        p_channel_type: p.channel_type,
        p_begin_rd: p.begin_rd,
        p_finish_rd: p.finish_rd,
        p_default_interval: p.default_interval,
        p_manning_n: p.manning_n,
        p_source_type: p.source_type,
        p_source_file_path: p.source_file_path ?? null,
        p_drawing_rows: p.drawing_rows ?? [],
        p_stamp_config: p.stamp_config ?? null,
        p_reaches: p.reaches ?? [],
        p_snapshot_rows: p.snapshot_rows ?? null,
      }
    );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ projectId });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to save project.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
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

    const id = request.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing project id" }, { status: 400 });
    }

    const { error } = await supabase
      .from("l_section_projects")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ deleted: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to delete project.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
