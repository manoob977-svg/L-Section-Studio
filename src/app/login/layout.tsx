import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Engineer Sign In — Gmail & Email Portal",
  description:
    "Sign in to Auto L-Section Studio with Gmail (Google) or Email to access Canal & Drain CAD L-Section drafting, Interval Calculator, AI OCR, and Cloud Sync.",
  path: "/login",
});

export default function LoginLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
