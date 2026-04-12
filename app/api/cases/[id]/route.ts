import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getCaseById } from "@/lib/mock-data";

export async function GET(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const c = getCaseById(id);
  if (!c) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ case: c });
}
