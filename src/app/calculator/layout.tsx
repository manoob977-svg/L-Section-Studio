import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "L-Section RD Interval Calculator & AI Vision OCR",
  description:
    "Calculate L-Section stations at 100, 250, 500, and 1000 ft intervals with odd-boundary snapping, AI PDF/Image OCR table extraction, Excel/PDF export, and direct CAD Studio push.",
  path: "/calculator",
});

export default function CalculatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
