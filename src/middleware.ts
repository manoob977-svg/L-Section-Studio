import { NextRequest, NextResponse } from "next/server";

const BLOCKED_PROBE_PREFIXES = [
  "/.env",
  "/.git",
  "/wp-admin",
  "/wp-login",
  "/xmlrpc.php",
  "/phpmyadmin",
  "/admin.php",
  "/shell.php",
];

export function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname.toLowerCase();

  // Immediately reject common automated vulnerability scanner probes
  if (BLOCKED_PROBE_PREFIXES.some((prefix) => path.startsWith(prefix))) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const response = NextResponse.next();

  // Hide private admin & API endpoints from search engines and scrapers
  if (
    path.startsWith("/admin") ||
    path.startsWith("/api/") ||
    path.startsWith("/auth/")
  ) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|ia-logo.png|whatsapp-logo.webp|images/|logos/).*)",
  ],
};
