import type { PolicyChartSignal, PolicyThresholdRow } from "@/lib/insurance-engine/policy-row-types";
import type { EhrPatient } from "@/lib/mock-ehr/types";
import type { EhrDocKind } from "@/lib/mock-ehr/types";

function daysBetween(isoA: string, isoB: string): number {
  const a = new Date(isoA + "T12:00:00Z").getTime();
  const b = new Date(isoB + "T12:00:00Z").getTime();
  return Math.floor(Math.abs(b - a) / (24 * 60 * 60 * 1000));
}

function latestDocOfKinds(ehr: EhrPatient, kinds: EhrDocKind[]) {
  const hits = ehr.documents.filter((d) => kinds.includes(d.kind));
  if (hits.length === 0) return null;
  return hits.sort((a, b) => (a.effectiveDate < b.effectiveDate ? 1 : -1))[0]!;
}

function latestLab(ehr: EhrPatient) {
  if (ehr.labs.length === 0) return null;
  return [...ehr.labs].sort((a, b) => (a.collectedAt < b.collectedAt ? 1 : -1))[0]!;
}

function hasSignedSpecialty(ehr: EhrPatient, needles: string[]) {
  return ehr.specialistNotes.some(
    (n) => n.signed && needles.some((s) => n.specialty.toLowerCase().includes(s.toLowerCase())),
  );
}

function signalSatisfied(sig: PolicyChartSignal, ehr: EhrPatient, asOfDate: string): boolean {
  switch (sig) {
    case "id_proof":
      return ehr.documents.some((d) => d.kind === "ID_PROOF");
    case "insurance_card":
      return ehr.documents.some((d) => d.kind === "INSURANCE_CARD");
    case "labs_near_admission": {
      const lab = latestLab(ehr);
      if (!lab) return false;
      return daysBetween(lab.collectedAt, ehr.admissionDate) <= 7;
    }
    case "imaging_recency_15d": {
      const img = latestDocOfKinds(ehr, ["USG", "CT", "MRI"]);
      if (!img) return false;
      return daysBetween(img.effectiveDate, asOfDate) <= 15;
    }
    case "signed_surgery_note":
      return hasSignedSpecialty(ehr, ["surgery", "surgical", "surgeon"]);
    case "signed_cardiology_note":
      return hasSignedSpecialty(ehr, ["cardio", "cardiology"]);
    case "angiography_recency_90d": {
      const ang = latestDocOfKinds(ehr, ["ANGIOGRAPHY"]);
      if (!ang) return false;
      return daysBetween(ang.effectiveDate, asOfDate) <= 90;
    }
    case "anaesthesia_fitness_doc":
      return ehr.documents.some((d) => d.kind === "ANESTHESIA_FITNESS");
    case "conservative_weeks_4":
      return ehr.conservativeWeeksDocumented >= 4;
    default:
      return false;
  }
}

/** 0–1 score: how much of the row’s expected chart evidence is present. No signals → 1 (neutral). */
export function chartEvidenceScoreForRow(row: PolicyThresholdRow, ehr: EhrPatient, asOfDate: string): number {
  const sigs = row.chartSignals;
  if (!sigs?.length) return 1;
  let ok = 0;
  for (const s of sigs) {
    if (signalSatisfied(s, ehr, asOfDate)) ok += 1;
  }
  return ok / sigs.length;
}

export function chartEvidenceGapsForRow(row: PolicyThresholdRow, ehr: EhrPatient, asOfDate: string): string[] {
  const sigs = row.chartSignals;
  if (!sigs?.length) return [];
  const gaps: string[] = [];
  for (const s of sigs) {
    if (!signalSatisfied(s, ehr, asOfDate)) gaps.push(s);
  }
  return gaps;
}
