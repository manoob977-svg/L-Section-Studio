import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Canal L-Section CAD Drawing Studio (New & Revised)",
  description:
    "Draft Punjab Irrigation New & Revised Canal L-Sections with Lacey's 'f', FSL, Bed Level, Bank Level, live multi-sheet SVG preview, 2-sheet Excel, Plotter PDF & AutoCAD DXF export.",
  path: "/canal",
});

export default function CanalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
