import { redirect } from "next/navigation";
import { buildPageMetadata } from "@/lib/seo";
import { getCurrentAccessContext } from "@/lib/server-access";

export const metadata = buildPageMetadata({
  title: "Owner Admin Console",
  description: "Private administrative console for Auto L-Section Studio.",
  path: "/admin",
  noIndex: true,
});

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await getCurrentAccessContext();
  if (!ctx.authenticated || !ctx.isAdmin) {
    redirect("/dashboard");
  }
  return children;
}
