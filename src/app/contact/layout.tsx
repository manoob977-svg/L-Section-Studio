import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Contact & Engineering Support",
  description:
    "Contact Auto L-Section Studio for technical support, custom Punjab Irrigation title block requests, Raast & JazzCash package verification, or engineering collaborations.",
  path: "/contact",
});

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
