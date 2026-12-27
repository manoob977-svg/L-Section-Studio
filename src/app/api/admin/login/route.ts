import { NextRequest, NextResponse } from "next/server";
import {
  checkRateLimit,
  getRateLimitClientIp,
  resetRateLimit,
} from "@/lib/rate-limit";
import {
  ADMIN_COOKIE_NAME,
  createSignedAdminToken,
  verifyAdminCredentials,
} from "@/lib/server-access";

export async function POST(request: NextRequest) {
  const ip = getRateLimitClientIp(request.headers);
  const limitKey = `admin-login:${ip}`;
  const rl = checkRateLimit(limitKey, 5, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: `Too many failed attempts. Locked for ${rl.retryAfterSeconds}s.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(rl.retryAfterSeconds) },
      }
    );
  }

  try {
    const body = await request.json();
    const username = String(body.username ?? "");
    const password = String(body.password ?? "");

    if (!verifyAdminCredentials(username, password)) {
      return NextResponse.json(
        { error: "Invalid Admin credentials." },
        { status: 401 }
      );
    }

    resetRateLimit(limitKey);
    const token = createSignedAdminToken(username.trim() || "Admin");
    const response = NextResponse.json({ ok: true, username: "Admin" });
    response.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch {
    return NextResponse.json(
      { error: "Invalid login payload." },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
