import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Title Block & Engineering Stamps Studio",
  description:
    "Customize Government of Punjab, Irrigation Department, NESPAK & BARQAAB logos, Drawn/Checked/Approved credits, box widths, fonts, and live CAD title block previews.",
  path: "/stamps",
});

export default function StampsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
