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

export interface EhrVitalSignSet {
  /** ISO date-time or date */
  at: string;
  bp?: string;
  hr?: number;
  spo2?: number;
  tempC?: number;
  rr?: number;
}

export interface EhrMedicationOrder {
  name: string;
  route: string;
  dose?: string;
  /** ISO date */
  started: string;
  status?: "active" | "held" | "stopped";
}

export interface EhrOrderLine {
  text: string;
  /** ISO date */
  orderedAt: string;
  status?: string;
}

/** ICD-10-CM style problem row (mock coding; not a certified encoder). */
export interface EhrProblemRow {
  /** e.g. K80.20 */
  icd10: string;
  /** Clinical wording aligned with `diagnoses[]` when both exist */
  description: string;
  /** ISO date when problem was last affirmed on chart */
  recordedDate?: string;
  /** e.g. active, resolved, remission — display only */
  clinicalStatus?: string;
}

/** Interdisciplinary roster (mock). */
export interface EhrCareTeamMember {
  role: string;
  name: string;
  /** ISO date or free text */
  since?: string;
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
  /** Optional richer chart — used for demos and policy weighting. */
  allergies?: string[];
  vitals?: EhrVitalSignSet[];
  medications?: EhrMedicationOrder[];
  orders?: EhrOrderLine[];
  /** One-paragraph chart summary for insurer-facing narratives */
  encounterSummary?: string;
  /** Longitudinal problems not primary to this admission (demo coding). */
  pastMedicalHistory?: string[];
  /** OPD / continuity physician (text). */
  primaryCarePhysician?: string;
  /** Structured care team beyond attending. */
  careTeam?: EhrCareTeamMember[];
  familyHistory?: string[];
  socialHistory?: string;
  immunizations?: string[];
  /** Anthropometrics at admission (estimated in mock charts). */
  heightCm?: number;
  weightKg?: number;
  bloodGroup?: string;
  /** e.g. Full code, DNR/DNI — demo only */
  codeStatus?: string;
  languagePreferred?: string;
  /** ADT / billing class stub */
  patientClass?: string;
}
