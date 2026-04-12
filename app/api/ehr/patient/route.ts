import { NextResponse } from "next/server";
import { ensurePersistedMockDataHydrated } from "@/lib/mock-data-persisted-bootstrap";
import { getSession } from "@/lib/session";
import { getEhrPatient, listMockEhrIndex } from "@/lib/mock-ehr/records";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  ensurePersistedMockDataHydrated();

  const { searchParams } = new URL(request.url);
  const lookup = (searchParams.get("lookup") ?? "").trim();
  if (!lookup) {
    return NextResponse.json({
      error: "Missing lookup",
      hint: "Pass ?lookup=UHID or MRN",
      knownPatients: listMockEhrIndex(),
    });
  }
  const ehr = getEhrPatient(lookup);
  if (!ehr) {
    return NextResponse.json(
      {
        error: "Patient not found in mock EHR",
        lookup,
        knownPatients: listMockEhrIndex(),
      },
      { status: 404 },
    );
  }
  return NextResponse.json({ ehr });
}
