import { getDrainPageMetadata } from "@/lib/seo";
import { DrainStudioClient } from "@/components/DrainStudioClient";

export const metadata = getDrainPageMetadata("new");

export default function DrainLSectionSoftwarePage() {
  return <DrainStudioClient defaultMode="new" />;
}
