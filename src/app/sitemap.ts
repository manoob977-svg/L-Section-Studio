import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteUrl();
  const lastModified = new Date();

  const routes: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
    priority: number;
  }> = [
    { path: "/", changeFrequency: "weekly", priority: 1.0 },
    { path: "/about", changeFrequency: "monthly", priority: 0.8 },
    { path: "/contact", changeFrequency: "monthly", priority: 0.75 },
    { path: "/disclaimer", changeFrequency: "monthly", priority: 0.6 },
    { path: "/privacy-policy", changeFrequency: "monthly", priority: 0.6 },
    { path: "/pricing", changeFrequency: "weekly", priority: 0.9 },
    { path: "/calculator", changeFrequency: "weekly", priority: 0.9 },
    { path: "/canal", changeFrequency: "weekly", priority: 0.85 },
    { path: "/canal-l-section-software", changeFrequency: "weekly", priority: 0.9 },
    { path: "/revised-canal-l-section", changeFrequency: "weekly", priority: 0.9 },
    { path: "/drain", changeFrequency: "weekly", priority: 0.85 },
    { path: "/drain-l-section-software", changeFrequency: "weekly", priority: 0.9 },
    { path: "/revised-drain-l-section", changeFrequency: "weekly", priority: 0.9 },
    { path: "/stamps", changeFrequency: "monthly", priority: 0.75 },
    { path: "/settings", changeFrequency: "monthly", priority: 0.7 },
    { path: "/dashboard", changeFrequency: "weekly", priority: 0.8 },
    { path: "/login", changeFrequency: "monthly", priority: 0.6 },
  ];

  return routes.map((r) => ({
    url: `${siteUrl}${r.path === "/" ? "" : r.path}`,
    lastModified,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));
}
