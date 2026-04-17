import type { EhrPatient } from "@/lib/mock-ehr/types";

const DOC_KINDS = new Set([
  "USG",
  "CT",
  "MRI",
  "LAB_PANEL",
  "CARDIOLOGY_NOTE",
  "SURGEON_NOTE",
  "DISCHARGE_SUMMARY",
  "ID_PROOF",
  "INSURANCE_CARD",
  "ANGIOGRAPHY",
  "ECHO",
  "ANESTHESIA_FITNESS",
]);

function isDocKind(x: unknown): x is EhrPatient["documents"][number]["kind"] {
  return typeof x === "string" && DOC_KINDS.has(x);
}

/** Minimal structural validation so bad JSON cannot crash the PA flow. */
export function parseEhrPatientJson(raw: unknown): { ok: true; patient: EhrPatient } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") return { ok: false, error: "Body must be a JSON object." };
  const o = raw as Record<string, unknown>;

  if (typeof o.uhid !== "string" || !o.uhid.trim()) return { ok: false, error: "Field uhid (string) is required." };
  if (typeof o.mrn !== "string" || !o.mrn.trim()) return { ok: false, error: "Field mrn (string) is required." };
  if (typeof o.name !== "string") return { ok: false, error: "Field name (string) is required." };
  if (typeof o.age !== "number" || !Number.isFinite(o.age)) return { ok: false, error: "Field age (number) is required." };
  if (typeof o.sex !== "string") return { ok: false, error: "Field sex (string) is required." };
  if (typeof o.ward !== "string") return { ok: false, error: "Field ward (string) is required." };
  if (typeof o.admissionDate !== "string") return { ok: false, error: "Field admissionDate (ISO date string) is required." };
  if (!Array.isArray(o.diagnoses) || !o.diagnoses.every((d) => typeof d === "string"))
    return { ok: false, error: "Field diagnoses must be an array of strings." };
  if (o.problemList !== undefined) {
    if (!Array.isArray(o.problemList)) return { ok: false, error: "problemList must be an array when present." };
    const icdRe = /^([A-TV-Z][0-9]{2})(\.[0-9A-Z]{1,4})?$/i;
    for (const pr of o.problemList) {
      if (!pr || typeof pr !== "object") return { ok: false, error: "Each problemList row must be an object." };
      const row = pr as Record<string, unknown>;
      if (typeof row.icd10 !== "string" || !row.icd10.trim()) return { ok: false, error: "problemList.icd10 (string) required." };
      if (!icdRe.test(row.icd10.trim())) {
        return { ok: false, error: `problemList.icd10 has invalid ICD-10-CM shape: ${row.icd10}` };
      }
      if (typeof row.description !== "string" || !row.description.trim()) {
        return { ok: false, error: "problemList.description (string) required." };
      }
    }
  }
  if (typeof o.insurerOnFile !== "string") return { ok: false, error: "Field insurerOnFile (string) is required." };
  if (typeof o.policyNumberOnFile !== "string") return { ok: false, error: "Field policyNumberOnFile (string) is required." };
  if (typeof o.attendingPhysician !== "string") return { ok: false, error: "Field attendingPhysician (string) is required." };
  if (!Array.isArray(o.documents)) return { ok: false, error: "Field documents must be an array." };
  for (const d of o.documents) {
    if (!d || typeof d !== "object") return { ok: false, error: "Each document must be an object." };
    const doc = d as Record<string, unknown>;
    if (typeof doc.id !== "string") return { ok: false, error: "document.id (string) required." };
    if (!isDocKind(doc.kind)) return { ok: false, error: `document.kind invalid: ${String(doc.kind)}` };
    if (typeof doc.title !== "string") return { ok: false, error: "document.title required." };
    if (typeof doc.effectiveDate !== "string") return { ok: false, error: "document.effectiveDate required." };
    if (typeof doc.summary !== "string") return { ok: false, error: "document.summary required." };
  }
  if (!Array.isArray(o.labs)) return { ok: false, error: "Field labs must be an array." };
  for (const l of o.labs) {
    if (!l || typeof l !== "object") return { ok: false, error: "Each lab must be an object." };
    const lab = l as Record<string, unknown>;
    if (typeof lab.panel !== "string" || typeof lab.collectedAt !== "string" || typeof lab.impression !== "string") {
      return { ok: false, error: "Each lab needs panel, collectedAt, impression strings." };
    }
  }
  if (!Array.isArray(o.specialistNotes)) return { ok: false, error: "Field specialistNotes must be an array." };
  for (const n of o.specialistNotes) {
    if (!n || typeof n !== "object") return { ok: false, error: "Each specialist note must be an object." };
    const sn = n as Record<string, unknown>;
    if (typeof sn.specialty !== "string" || typeof sn.dated !== "string" || typeof sn.headline !== "string")
      return { ok: false, error: "specialistNotes need specialty, dated, headline." };
    if (typeof sn.signed !== "boolean") return { ok: false, error: "specialistNotes.signed must be boolean." };
  }
  const cw = o.conservativeWeeksDocumented;
  if (typeof cw !== "number" || !Number.isFinite(cw) || cw < 0) {
    return { ok: false, error: "conservativeWeeksDocumented must be a non-negative number." };
  }
  if (o.heightCm !== undefined) {
    if (typeof o.heightCm !== "number" || !Number.isFinite(o.heightCm)) {
      return { ok: false, error: "heightCm must be a number when present." };
    }
    if (o.heightCm < 50 || o.heightCm > 230) {
      return { ok: false, error: "heightCm looks implausible (expected 50-230 cm)." };
    }
  }
  if (o.weightKg !== undefined) {
    if (typeof o.weightKg !== "number" || !Number.isFinite(o.weightKg)) {
      return { ok: false, error: "weightKg must be a number when present." };
    }
    if (o.weightKg < 2 || o.weightKg > 300) {
      return { ok: false, error: "weightKg looks implausible (expected 2-300 kg)." };
    }
  }
  if (typeof o.age === "number" && Number.isFinite(o.age)) {
    const age = o.age;
    const height = typeof o.heightCm === "number" ? o.heightCm : null;
    const weight = typeof o.weightKg === "number" ? o.weightKg : null;
    if (age <= 8 && weight !== null && weight > 45) {
      return { ok: false, error: `weightKg ${weight} is not plausible for age ${age} in this mock dataset.` };
    }
    if (age <= 8 && height !== null && height > 150) {
      return { ok: false, error: `heightCm ${height} is not plausible for age ${age} in this mock dataset.` };
    }
    if (age <= 5 && weight !== null && weight > 30) {
      return { ok: false, error: `weightKg ${weight} is not plausible for age ${age} in this mock dataset.` };
    }
  }
  return { ok: true, patient: o as unknown as EhrPatient };
}
