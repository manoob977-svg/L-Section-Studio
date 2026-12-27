import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Drain L-Section CAD Drawing Studio (New & Revised)",
  description:
    "Draft Surface & Sub-Drain New & Revised L-Sections with Culvert, Outfall & W.C Crossing markers, Manning's velocity, NSL profile, Excel, Plotter PDF & AutoCAD DXF export.",
  path: "/drain",
});

export default function DrainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
