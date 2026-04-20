import { NextResponse } from "next/server";
import { ensurePersistedMockDataHydrated } from "@/lib/mock-data-persisted-bootstrap";
import { getSession } from "@/lib/session";
import { getEhrPatient } from "@/lib/mock-ehr/records";
import { coerceInsurerKey } from "@/lib/insurance-engine/coerce-insurer";
import { evaluateThresholds } from "@/lib/insurance-engine/evaluate";
import type { EvaluationContext } from "@/lib/insurance-engine/types";
import { productsForInsurer } from "@/lib/insurance-engine/catalog";
import { getPolicyBank, toPrototypeInsurer } from "@/lib/insurance-engine/policy-databank";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  ensurePersistedMockDataHydrated();

  let body: {
    uhid?: string;
    patientName?: string;
    insurerName?: string;
    diagnosis?: string;
    plannedProcedure?: string;
    reasonForPa?: string;
    physicianJustification?: string;
    policyNumber?: string;
    asOfDate?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const lookup = (body.uhid ?? "").trim();
  if (!lookup) {
    return NextResponse.json({ error: "uhid is required (mock EHR lookup)" }, { status: 400 });
  }

  const ehr = getEhrPatient(lookup);
  if (!ehr) {
    return NextResponse.json(
      { error: "Unknown UHID/MRN in mock EHR", lookup },
      { status: 404 },
    );
  }

  const asOf = (body.asOfDate ?? "").trim() || new Date().toISOString().slice(0, 10);
  const insurer = coerceInsurerKey(body.insurerName ?? ehr.insurerOnFile);

  const ctx: EvaluationContext = {
    asOfDate: asOf,
    patientName: (body.patientName ?? ehr.name).trim(),
    insurer,
    diagnosis: (body.diagnosis ?? ehr.diagnoses[0] ?? "").trim(),
    plannedProcedure: (body.plannedProcedure ?? "").trim(),
    reasonForPa: (body.reasonForPa ?? "").trim(),
    physicianJustification: (body.physicianJustification ?? "").trim(),
    policyNumber: (body.policyNumber ?? ehr.policyNumberOnFile).trim(),
    ehr,
  };

  const checks = evaluateThresholds(ctx);
  const products = productsForInsurer(insurer);
  const bank = getPolicyBank(toPrototypeInsurer(insurer));

  return NextResponse.json({
    checks,
    engine: { rulesetId: bank.rulesetId, asOfDate: asOf, evaluatedBy: session.email, source: "policy-bank+bind+chart" },
    mockEhr: { uhid: ehr.uhid, mrn: ehr.mrn, chartInsurer: ehr.insurerOnFile },
    insuranceProducts: products,
  });
}
