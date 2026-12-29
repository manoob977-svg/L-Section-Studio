import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Canal L-Section Software",
  description:
    "Unified Canal & Drain L-Section Engineering Console with quick access to New/Revised Canal & Drain CAD Studios, RD Interval Calculator, Stamps Studio, and Formulas.",
  path: "/dashboard",
});

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
