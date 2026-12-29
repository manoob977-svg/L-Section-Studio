import { headers } from "next/headers";

export interface ClientNetworkInfo {
  ipAddress: string;
  areaLocation: string;
  userAgentSummary: string;
}

function safeDecodeHeader(val: string | null): string {
  if (!val) return "";
  try {
    return decodeURIComponent(val).trim();
  } catch {
    return val.trim();
  }
}

function isLocalOrPrivateIp(ip: string): boolean {
  if (!ip) return true;
  const clean = ip.replace(/^::ffff:/i, "").trim().toLowerCase();
  if (
    clean === "::1" ||
    clean === "localhost" ||
    clean.startsWith("127.") ||
    clean.startsWith("10.") ||
    clean.startsWith("192.168.") ||
    clean.startsWith("fc") ||
    clean.startsWith("fd") ||
    clean === "unknown"
  ) {
    return true;
  }
  const m172 = clean.match(/^172\.(\d+)\./);
  if (m172) {
    const second = Number(m172[1]);
    if (second >= 16 && second <= 31) return true;
  }
  return false;
}

function summarizeUserAgent(ua: string | null): string {
  if (!ua) return "Unknown Device";
  let browser = "Browser";
  if (ua.includes("Edg/")) browser = "Edge";
  else if (ua.includes("Chrome/")) browser = "Chrome";
  else if (ua.includes("Firefox/")) browser = "Firefox";
  else if (ua.includes("Safari/") && !ua.includes("Chrome/")) browser = "Safari";

  let os = "Desktop";
  if (ua.includes("Android")) os = "Android";
  else if (ua.includes("iPhone") || ua.includes("iPad")) os = "iOS";
  else if (ua.includes("Windows")) os = "Windows";
  else if (ua.includes("Mac OS")) os = "macOS";
  else if (ua.includes("Linux")) os = "Linux";

  return `${browser} • ${os}`;
}

async function lookupIpGeo(
  ip?: string
): Promise<{ ip?: string; area?: string } | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1400);
    const endpoint = ip
      ? `https://ipwho.is/${encodeURIComponent(ip)}`
      : "https://ipwho.is/";
    const res = await fetch(endpoint, {
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      success?: boolean;
      ip?: string;
      city?: string;
      region?: string;
      country?: string;
    };
    if (data.success === false) return null;
    const parts = [data.city, data.region, data.country].filter(Boolean);
    return {
      ip: data.ip || undefined,
      area: parts.length > 0 ? parts.join(", ") : undefined,
    };
  } catch {
    return null;
  }
}

/**
 * Extracts caller IP, geographic area/location (via Vercel/Cloudflare headers
 * with public-IP lookup fallback for direct/local hosts), and device/browser label.
 */
export async function getClientNetworkInfo(
  explicitHeaders?: Headers
): Promise<ClientNetworkInfo> {
  const h = explicitHeaders ?? (await headers());

  const forwarded = h.get("x-forwarded-for");
  const rawIp =
    h.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("cf-connecting-ip")?.trim() ||
    h.get("x-real-ip")?.trim() ||
    (forwarded ? forwarded.split(",")[0]?.trim() : null) ||
    "127.0.0.1";

  let ipAddress = rawIp.replace(/^::ffff:/i, "").trim() || "127.0.0.1";
  if (ipAddress === "::1") ipAddress = "127.0.0.1";

  const city =
    safeDecodeHeader(h.get("x-vercel-ip-city")) ||
    safeDecodeHeader(h.get("cf-ipcity"));
  const region = safeDecodeHeader(h.get("x-vercel-ip-country-region"));
  const country =
    safeDecodeHeader(h.get("x-vercel-ip-country")) ||
    safeDecodeHeader(h.get("cf-ipcountry"));

  const headerParts = [city, region, country].filter(Boolean);
  let areaLocation = headerParts.join(", ");

  if (!areaLocation) {
    if (isLocalOrPrivateIp(ipAddress)) {
      const geo = await lookupIpGeo();
      if (geo?.ip) {
        ipAddress = `${geo.ip} (Local)`;
      }
      areaLocation = geo?.area
        ? `${geo.area} (Localhost)`
        : "Localhost / LAN";
    } else {
      const geo = await lookupIpGeo(ipAddress);
      areaLocation = geo?.area || "Online (Area Unavailable)";
    }
  }

  return {
    ipAddress,
    areaLocation,
    userAgentSummary: summarizeUserAgent(h.get("user-agent")),
  };
}
