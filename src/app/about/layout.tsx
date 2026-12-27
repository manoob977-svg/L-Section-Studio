import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "About Auto L-Section Studio — Canal & Drain Engineering Suite",
  description:
    "Learn about Auto L-Section Studio by Irfan Aslam — an irrigation and drainage CAD drafting, RD interval calculation, AI OCR extraction, and AutoCAD DXF export platform built for Punjab Irrigation standards.",
  path: "/about",
});

export default function AboutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
