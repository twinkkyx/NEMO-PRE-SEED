/** Client / API shapes aligned with Prisma enums (mock + future DB). */

export type UserRole = "doctor" | "admin" | "manager" | "patient";

export type CaseStatus =
  | "DRAFT_CREATED"
  | "AWAITING_DOCTOR_REVIEW"
  | "READY_TO_SUBMIT"
  | "SUBMITTED_TO_INSURER"
  | "INSURER_QUERY_RECEIVED"
  | "NEEDS_MORE_INFO"
  | "APPROVED"
  | "PARTIALLY_APPROVED"
  | "DENIED"
  | "CLAIM_SETTLED";

export type DocumentType =
  | "DISCHARGE_SUMMARY"
  | "PRESCRIPTION"
  | "INVESTIGATION_REPORT"
  | "LAB_REPORT"
  | "IMAGING_REPORT"
  | "DOCTOR_NOTE"
  | "ESTIMATE_SHEET"
  | "INSURER_FORM"
  | "ID_OR_POLICY"
  | "OTHER";

export type TimelineEventType =
  | "ADMISSION"
  | "SYMPTOMS_NOTED"
  | "DIAGNOSIS_ENTERED"
  | "LABS_UPLOADED"
  | "TREATMENT_STARTED"
  | "DISCHARGE_SUMMARY_UPLOADED"
  | "PRIOR_AUTH_SUBMITTED"
  | "INSURER_QUERY_RECEIVED"
  | "INSURER_RESPONSE"
  | "CLAIM_COMPLETED";

export type AIDraftStatus = "DRAFT" | "REVIEW_REQUESTED" | "APPROVED";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  hospitalName: string;
}

export interface MockUser extends SessionUser {
  password: string;
}

export interface TimelineEvent {
  id: string;
  eventType: TimelineEventType;
  occurredAt: string;
  title: string;
  detail?: string;
}

export interface MockDocument {
  id: string;
  fileName: string;
  fileUrl: string;
  documentType: DocumentType;
  extractedText: string | null;
  uploadedById: string;
  uploadedAt: string;
}

export interface MockStructuredField {
  id: string;
  fieldName: string;
  fieldValue: string;
  confidenceScore: number | null;
  sourceDocumentId: string | null;
  updatedById: string;
  updatedAt: string;
}

export interface MockAIDraft {
  id: string;
  version: number;
  draftType: "PRIOR_AUTH" | "CLAIM_JUSTIFICATION" | "INSURER_RESPONSE";
  content: string;
  status: AIDraftStatus;
  createdById: string;
  updatedAt: string;
}

export interface MockActivity {
  id: string;
  userId: string;
  actionType: string;
  note: string | null;
  oldValue: string | null;
  newValue: string | null;
  createdAt: string;
}

export interface PatientCaseDetail {
  id: string;
  patientName: string;
  age: number;
  sex: string;
  hospitalId: string;
  uhid: string;
  doctorId: string;
  doctorName: string;
  insurerName: string;
  policyNumber: string | null;
  diagnosis: string;
  admissionDate: string;
  dischargeDate: string | null;
  requestedItem: string | null;
  currentStatus: CaseStatus;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  timeline: TimelineEvent[];
  documents: MockDocument[];
  structuredFields: MockStructuredField[];
  aiDrafts: MockAIDraft[];
  activities: MockActivity[];
  /** Demo: case built from TPA-entered hospital/MRN id only */
  demoAutomated?: boolean;
  demoHospitalRecordId?: string;
}

export interface CaseListRow {
  id: string;
  patientName: string;
  /** What the hospital uses to look up the patient (MRN / registration id) */
  patientHospitalId: string;
  diagnosis: string;
  insurerName: string;
  doctorName: string;
  currentStatus: CaseStatus;
  updatedAt: string;
  admissionDate: string;
  dischargeDate: string | null;
}
