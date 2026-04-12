import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { buildDemoPatientPreview } from "@/lib/demo-pa-wizard";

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

  const preview = buildDemoPatientPreview(hospitalId);
  return NextResponse.json({ preview });
}
