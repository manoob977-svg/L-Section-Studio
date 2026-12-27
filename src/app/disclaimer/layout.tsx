import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Engineering & Software Disclaimer",
  description:
    "Read the engineering and software disclaimer for Auto L-Section Studio regarding Canal & Drain hydraulic calculations, AI Vision OCR extraction, CAD DXF exports, and professional engineer sign-off.",
  path: "/disclaimer",
});

export default function DisclaimerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
