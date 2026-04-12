import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { buildAutomatedPACase } from "@/lib/automated-case";
import { pushDynamicCase } from "@/lib/case-store";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { hospitalId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const hospitalId = (body.hospitalId ?? "").trim();
  if (!hospitalId) {
    return NextResponse.json({ error: "Enter the patient’s hospital ID or MRN." }, { status: 400 });
  }

  const c = buildAutomatedPACase(hospitalId, session.id);
  pushDynamicCase(c);

  return NextResponse.json({ id: c.id });
}
