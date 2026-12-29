import type { Metadata } from "next";
import { getCanalPageMetadata } from "@/lib/seo";
import { CanalStudioClient } from "@/components/CanalStudioClient";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}): Promise<Metadata> {
  const resolved = await searchParams;
  const mode = resolved?.mode === "revised" ? "revised" : "new";
  return getCanalPageMetadata(mode);
}

export default function CanalPage() {
  return <CanalStudioClient defaultMode="new" />;
}
