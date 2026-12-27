import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Owner Admin Access",
  description: "Private administrative sign-in portal for Auto L-Section Studio.",
  path: "/admin-access",
  noIndex: true,
});

export default function AdminAccessLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
