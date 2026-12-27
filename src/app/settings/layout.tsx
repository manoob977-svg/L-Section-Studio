import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Hydraulic Constants, Manning's n & Formulas",
  description:
    "Calibrate Manning's roughness coefficient (n) for Canals and Drains, switch Light/Dark UI & CAD sheet themes, and review Punjab Irrigation hydraulic equations.",
  path: "/settings",
});

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
