import { NextResponse } from "next/server";
import { getCurrentAccessContext } from "@/lib/server-access";

export const dynamic = "force-dynamic";

export async function GET() {
  const ctx = await getCurrentAccessContext();
  return NextResponse.json(ctx);
}
