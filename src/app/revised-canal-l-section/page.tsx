import { getCanalPageMetadata } from "@/lib/seo";
import { CanalStudioClient } from "@/components/CanalStudioClient";

export const metadata = getCanalPageMetadata("revised");

export default function RevisedCanalLSectionPage() {
  return <CanalStudioClient defaultMode="revised" />;
}
