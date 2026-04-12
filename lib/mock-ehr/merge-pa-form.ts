import { getProblemList } from "@/lib/mock-ehr/chart-problems";
import type { EhrPatient } from "@/lib/mock-ehr/types";

export type PrototypeInsurer = "Star Health" | "HDFC Ergo";

export function chartInsurerToPrototype(ehrInsurer: string): PrototypeInsurer {
  return ehrInsurer.toLowerCase().includes("hdfc") ? "HDFC Ergo" : "Star Health";
}

export function inferPlannedProcedureFromDiagnoses(diagnoses: string[], fallback: string): string {
  const d = diagnoses.join(" ").toLowerCase();
  if (d.includes("append")) return "Appendectomy";
  if (d.includes("coronary") || d.includes("cad") || d.includes("vessel")) return "CABG";
  if (d.includes("chole") || d.includes("gall") || d.includes("biliary")) return "Laparoscopic cholecystectomy";
  if (d.includes("hernia")) return "Inguinal hernia repair";
  if (d.includes("ectopic")) return "Laparoscopic surgery";
  if (d.includes("torsion")) return "Emergency scrotal exploration";
  if (d.includes("stroke")) return "Inpatient neuro care";
  if (d.includes("pneumonia") || d.includes("cap")) return "Inpatient medical management";
  if (d.includes("retention") || d.includes("bph")) return "Urology procedure";
  return fallback;
}

export type PaFormSlice = {
  patientName: string;
  age: string;
  gender: string;
  uhid: string;
  diagnosis: string;
  reasonForPa: string;
  insurerName: PrototypeInsurer;
  policyNumber: string;
  tpaName: string;
  plannedProcedure: string;
};

export function defaultTpaForInsurer(insurer: PrototypeInsurer): string {
  return insurer === "HDFC Ergo" ? "MD India Health Services" : "MediAssist";
}

export function mergeEhrIntoPaFormSlice(base: PaFormSlice, e: EhrPatient): PaFormSlice {
  const insurer = chartInsurerToPrototype(e.insurerOnFile);
  const problems = getProblemList(e);
  const dxStrings = problems.map((p) => p.description);
  const proc = inferPlannedProcedureFromDiagnoses(dxStrings, base.plannedProcedure);
  const reason =
    base.reasonForPa.length > 24
      ? base.reasonForPa
      : insurer === "HDFC Ergo"
        ? `Planned admission for ${problems[0]?.description ?? "care"} (${problems[0]?.icd10 ?? "—"}) with ${proc}. ` +
          `Conservative outpatient management (including oral therapy and watchful course where appropriate) has been insufficient with persistent symptoms. ` +
          `Recent labs and investigations on file support the diagnosis and severity and justify escalation to the planned inpatient / procedural management.`
        : `Admission for ${problems[0]?.description ?? "care"} (${problems[0]?.icd10 ?? "—"}) — planned ${proc} (pulled from mock EHR problem list).`;

  return {
    ...base,
    patientName: e.name,
    age: String(e.age),
    gender: e.sex,
    uhid: e.uhid,
    diagnosis: problems[0]?.description ?? e.diagnoses[0] ?? base.diagnosis,
    insurerName: insurer,
    policyNumber: e.policyNumberOnFile,
    plannedProcedure: proc,
    reasonForPa: reason,
    tpaName: defaultTpaForInsurer(insurer),
  };
}
