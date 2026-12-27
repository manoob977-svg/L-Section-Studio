import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Owner Admin Console",
  description: "Private administrative console for Auto L-Section Studio.",
  path: "/admin",
  noIndex: true,
});

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
