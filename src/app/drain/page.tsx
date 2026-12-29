import type { Metadata } from "next";
import { getDrainPageMetadata } from "@/lib/seo";
import { DrainStudioClient } from "@/components/DrainStudioClient";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}): Promise<Metadata> {
  const resolved = await searchParams;
  const mode = resolved?.mode === "revised" ? "revised" : "new";
  return getDrainPageMetadata(mode);
}

export default function DrainPage() {
  return <DrainStudioClient defaultMode="new" />;
}
