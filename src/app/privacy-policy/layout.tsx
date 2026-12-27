import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Privacy Policy",
  description:
    "Privacy Policy for Auto L-Section Studio covering Gmail/Email authentication, Supabase cloud project storage, AI OCR uploads, payment verification proofs, cookies, and Adsterra advertising.",
  path: "/privacy-policy",
});

export default function PrivacyPolicyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
