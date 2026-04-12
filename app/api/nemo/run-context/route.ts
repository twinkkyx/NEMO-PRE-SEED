import { NextResponse } from "next/server";
import { ensurePersistedMockDataHydrated } from "@/lib/mock-data-persisted-bootstrap";
import { getPolicyBank } from "@/lib/insurance-engine/policy-databank";
import { chartInsurerToPrototype, type PrototypeInsurer } from "@/lib/mock-ehr/merge-pa-form";
import { getAllMockEhrPatients, getEhrPatient } from "@/lib/mock-ehr/records";
import { getSession } from "@/lib/session";

/** Query-only fallback when there is no resolved chart for the UHID. */
function insurerFromQueryParam(raw: string | null): PrototypeInsurer | null {
  if (!raw?.trim()) return null;
  const t = raw.trim().toLowerCase();
  if (t.includes("hdfc")) return "HDFC Ergo";
  return "Star Health";
}

/**
 * Single endpoint for NeMo UI: hydrated mock EHR chart, active policy databank (overrides applied),
 * and merged patient index. Always read through this route so the PA desk matches mock data studio / disk.
 */
export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  ensurePersistedMockDataHydrated();

  const { searchParams } = new URL(request.url);
  const uhid = (searchParams.get("uhid") ?? "").trim();
  const insurerParam = searchParams.get("insurer");

  const chart = uhid ? getEhrPatient(uhid) : null;
  /** When a chart exists, insurer on file drives the policy bank (UHID is authoritative for this mock). */
  const insurerUsed: PrototypeInsurer = chart
    ? chartInsurerToPrototype(chart.insurerOnFile)
    : insurerFromQueryParam(insurerParam) ?? "Star Health";
  const policyBank = getPolicyBank(insurerUsed);

  const patients = [...getAllMockEhrPatients()];

  return NextResponse.json({
    chart,
    policyBank,
    insurerUsed,
    patients,
    source: "mock-ehr+policy-databank",
  });
}
