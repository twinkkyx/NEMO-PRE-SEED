/** Structured mock EHR — replace with FHIR/HL7 adapters in production. */

export type EhrDocKind =
  | "USG"
  | "CT"
  | "MRI"
  | "LAB_PANEL"
  | "CARDIOLOGY_NOTE"
  | "SURGEON_NOTE"
  | "DISCHARGE_SUMMARY"
  | "ID_PROOF"
  | "INSURANCE_CARD"
  | "ANGIOGRAPHY"
  | "ECHO"
  | "ANESTHESIA_FITNESS";

export interface EhrDocument {
  id: string;
  kind: EhrDocKind;
  title: string;
  /** ISO date (calendar day) */
  effectiveDate: string;
  summary: string;
}

export interface EhrLabResult {
  panel: string;
  /** ISO date */
  collectedAt: string;
  impression: string;
}

export interface EhrSpecialistNote {
  specialty: string;
  /** ISO date */
  dated: string;
  signed: boolean;
  headline: string;
}

/** ICD-10-CM style problem row (mock coding; not a certified encoder). */
export interface EhrProblemRow {
  /** e.g. K80.20 */
  icd10: string;
  /** Clinical wording aligned with `diagnoses[]` when both exist */
  description: string;
}

export interface EhrPatient {
  /** Hospital MRN / registration */
  mrn: string;
  uhid: string;
  name: string;
  age: number;
  sex: string;
  ward: string;
  /** ISO date */
  admissionDate: string;
  /** Primary working diagnoses in chart */
  diagnoses: string[];
  /**
   * Coded problem list (ICD-10-CM). When omitted, the UI infers codes from {@link diagnoses} for display only.
   * For studio JSON / persistence, prefer setting this alongside `diagnoses` for a realistic EHR.
   */
  problemList?: EhrProblemRow[];
  insurerOnFile: string;
  policyNumberOnFile: string;
  attendingPhysician: string;
  documents: EhrDocument[];
  labs: EhrLabResult[];
  specialistNotes: EhrSpecialistNote[];
  /** Weeks of conservative therapy documented (0 if none) */
  conservativeWeeksDocumented: number;
}
