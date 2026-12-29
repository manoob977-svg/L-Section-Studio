import { getDrainPageMetadata } from "@/lib/seo";
import { DrainStudioClient } from "@/components/DrainStudioClient";

export const metadata = getDrainPageMetadata("revised");

export default function RevisedDrainLSectionPage() {
  return <DrainStudioClient defaultMode="revised" />;
}
