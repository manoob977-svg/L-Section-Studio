import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Private Admin Access",
  description: "Private owner admin login portal.",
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
