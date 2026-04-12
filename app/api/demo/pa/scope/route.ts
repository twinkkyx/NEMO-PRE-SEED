import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { buildDemoPAPurpose, buildDemoPolicyCheck, buildDemoRequirementGaps } from "@/lib/demo-pa-wizard";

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
    return NextResponse.json({ error: "Hospital ID required." }, { status: 400 });
  }

  const scope = buildDemoPAPurpose(hospitalId);
  const policy = buildDemoPolicyCheck(hospitalId);
  const requirements = buildDemoRequirementGaps();
  return NextResponse.json({ scope, policy, requirements });
}
