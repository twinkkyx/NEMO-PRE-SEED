import type { EhrPatient } from "@/lib/mock-ehr/types";

export type InsurerKey = "Star Health" | "HDFC Ergo" | "New India" | "United India" | "Bajaj Allianz";

export interface EvaluationContext {
  asOfDate: string;
  /** Name as entered on PA form — compared to EHR registration */
  patientName: string;
  insurer: InsurerKey;
  diagnosis: string;
  plannedProcedure: string;
  reasonForPa: string;
  /** Physician-owned narrative for medical necessity, if available. */
  physicianJustification?: string;
  policyNumber: string;
  ehr: EhrPatient;
}

export interface ThresholdCheckResult {
  id: string;
  question: string;
  answer: "yes" | "no";
  /** What the rule required vs what was found in EHR */
  source: string;
}
