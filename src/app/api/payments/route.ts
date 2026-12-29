import { NextRequest, NextResponse } from "next/server";
import { PLAN_MAP } from "@/lib/plans";
import { checkRateLimit, getRateLimitClientIp } from "@/lib/rate-limit";
import { getClientNetworkInfo } from "@/lib/request-geo";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
  hasServiceRoleKey,
} from "@/lib/supabase/server";
import type { PlanId } from "@/types/l-section";

const ALLOWED_RECEIPT_MIME = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);

function detectReceiptImageMime(bytes: Uint8Array): string | null {
  if (bytes.length < 12) return null;
  // PNG: 89 50 4E 47
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return "image/png";
  }
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  // WEBP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ requests: [] });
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
      .from("payment_requests")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ requests: data ?? [] });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to load payment history.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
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

    const rl = checkRateLimit(
      `payment-submit:${user.id}:${getRateLimitClientIp(request.headers)}`,
      8,
      10 * 60 * 1000
    );
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Too many payment requests. Try again in ${rl.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const formData = await request.formData();
    const planId = String(formData.get("plan_id") ?? "") as PlanId;
    const paymentMethod = String(formData.get("payment_method") ?? "");
    const senderAccount = String(formData.get("sender_account") ?? "").trim();
    const transactionId = String(formData.get("transaction_id") ?? "").trim();
    const receiptFile = formData.get("receipt");

    const plan = PLAN_MAP[planId];
    if (!plan) {
      return NextResponse.json({ error: "Invalid plan selected." }, { status: 400 });
    }
    if (paymentMethod !== "raast" && paymentMethod !== "jazzcash") {
      return NextResponse.json(
        { error: "Payment method must be Raast or JazzCash." },
        { status: 400 }
      );
    }
    if (!senderAccount || !transactionId) {
      return NextResponse.json(
        { error: "Sender Account/Phone and Transaction ID (TID) are required." },
        { status: 400 }
      );
    }

    const dbLookup = hasServiceRoleKey()
      ? createSupabaseAdminClient()
      : supabase;

    // Block suspended users from submitting requests
    try {
      const { data: profCheck } = await dbLookup
        .from("customer_profiles")
        .select("is_blocked, blocked_reason")
        .eq("user_id", user.id)
        .maybeSingle();
      if (profCheck?.is_blocked) {
        return NextResponse.json(
          {
            error: profCheck.blocked_reason
              ? `Account suspended: ${profCheck.blocked_reason}`
              : "Your account has been suspended by Admin.",
          },
          { status: 403 }
        );
      }
    } catch {
      // ignore if migration 005 not yet applied
    }

    // Cap pending requests per user (max 3) to prevent queue spam
    const { count: pendingCount } = await dbLookup
      .from("payment_requests")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("status", "pending");
    if ((pendingCount ?? 0) >= 3) {
      return NextResponse.json(
        {
          error:
            "You already have 3 pending payment requests awaiting Admin review.",
        },
        { status: 429 }
      );
    }

    // Block duplicate Transaction IDs across all users
    const { data: dupTid } = await dbLookup
      .from("payment_requests")
      .select("id")
      .ilike("transaction_id", transactionId)
      .limit(1);
    if (dupTid && dupTid.length > 0) {
      return NextResponse.json(
        {
          error:
            "This Transaction ID (TID) has already been submitted and cannot be reused.",
        },
        { status: 409 }
      );
    }

    let receiptPath: string | null = null;
    if (receiptFile instanceof File && receiptFile.size > 0) {
      if (receiptFile.size > 5 * 1024 * 1024) {
        return NextResponse.json(
          { error: "Receipt image must be under 5 MB (JPG, PNG, or WEBP)." },
          { status: 400 }
        );
      }
      if (receiptFile.type && !ALLOWED_RECEIPT_MIME.has(receiptFile.type.toLowerCase())) {
        return NextResponse.json(
          { error: "Only JPG, PNG, or WEBP receipt screenshots are allowed." },
          { status: 400 }
        );
      }
      const bytes = await receiptFile.arrayBuffer();
      const detectedMime = detectReceiptImageMime(new Uint8Array(bytes));
      if (!detectedMime) {
        return NextResponse.json(
          { error: "Receipt must be a valid JPG, PNG, or WEBP image." },
          { status: 400 }
        );
      }
      const ext =
        detectedMime === "image/png"
          ? "png"
          : detectedMime === "image/webp"
            ? "webp"
            : "jpg";
      const storagePath = `${user.id}/receipt_${Date.now()}.${ext}`;
      const { error: uploadErr } = await dbLookup.storage
        .from("l-section-uploads")
        .upload(storagePath, bytes, {
          contentType: detectedMime,
          upsert: false,
        });
      if (uploadErr) {
        return NextResponse.json(
          { error: `Receipt upload failed: ${uploadErr.message}` },
          { status: 500 }
        );
      }
      receiptPath = storagePath;
    }

    const netInfo = await getClientNetworkInfo(request.headers);

    // Apply Admin-configured permanent/loyalty discount if present
    let discountPercent = 0;
    try {
      const { data: prof } = await dbLookup
        .from("customer_profiles")
        .select("discount_percent")
        .eq("user_id", user.id)
        .maybeSingle();
      if (prof && typeof prof.discount_percent === "number") {
        discountPercent = Math.max(0, Math.min(100, prof.discount_percent));
      }
    } catch {
      // ignore if migration 004 not run yet
    }

    const finalAmountPkr = Math.max(
      0,
      Math.round((plan.pricePkr * (100 - discountPercent)) / 100)
    );

    const { data, error } = await supabase
      .from("payment_requests")
      .insert({
        user_id: user.id,
        user_email: user.email || "",
        user_name:
          user.user_metadata?.full_name || user.email?.split("@")[0] || "User",
        plan_id: plan.id,
        duration_days: plan.durationDays,
        amount_pkr: finalAmountPkr,
        discount_percent: discountPercent,
        payment_method: paymentMethod,
        sender_account: senderAccount,
        transaction_id: transactionId,
        receipt_path: receiptPath,
        ip_address: netInfo.ipAddress,
        area_location: netInfo.areaLocation,
        status: "pending",
      })
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json(
          {
            error:
              "This Transaction ID (TID) has already been submitted and cannot be reused.",
          },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ request: data });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to submit payment request.",
      },
      { status: 500 }
    );
  }
}
