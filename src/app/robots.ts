import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";

const PRIVATE_DISALLOW = ["/admin", "/admin-access", "/api/", "/auth/"];

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: PRIVATE_DISALLOW,
      },
      {
        userAgent: "Googlebot",
        allow: "/",
        disallow: PRIVATE_DISALLOW,
      },
      {
        userAgent: "Google-Extended",
        allow: "/",
        disallow: PRIVATE_DISALLOW,
      },
      {
        userAgent: "Bingbot",
        allow: "/",
        disallow: PRIVATE_DISALLOW,
      },
      {
        userAgent: "GPTBot",
        allow: "/",
        disallow: PRIVATE_DISALLOW,
      },
      {
        userAgent: "OAI-SearchBot",
        allow: "/",
        disallow: PRIVATE_DISALLOW,
      },
      {
        userAgent: "ChatGPT-User",
        allow: "/",
        disallow: PRIVATE_DISALLOW,
      },
      {
        userAgent: "ClaudeBot",
        allow: "/",
        disallow: PRIVATE_DISALLOW,
      },
      {
        userAgent: "anthropic-ai",
        allow: "/",
        disallow: PRIVATE_DISALLOW,
      },
      {
        userAgent: "PerplexityBot",
        allow: "/",
        disallow: PRIVATE_DISALLOW,
      },
      {
        userAgent: "Applebot-Extended",
        allow: "/",
        disallow: PRIVATE_DISALLOW,
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
