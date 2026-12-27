import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Paid Plans & Packages (PKR) — Raast ID & JazzCash",
  description:
    "Activate 1 Day (Rs. 5,000), 3 Days (Rs. 12,000), or 5 Days (Rs. 20,000) full access to Auto L-Section Studio via Raast ID and JazzCash.",
  path: "/pricing",
});

export default function PricingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
