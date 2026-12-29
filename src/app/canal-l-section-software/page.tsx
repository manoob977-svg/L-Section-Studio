import { getCanalPageMetadata } from "@/lib/seo";
import { CanalStudioClient } from "@/components/CanalStudioClient";

export const metadata = getCanalPageMetadata("new");

export default function CanalLSectionSoftwarePage() {
  return <CanalStudioClient defaultMode="new" />;
}
