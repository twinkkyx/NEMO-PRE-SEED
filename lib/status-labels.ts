import type { CaseStatus, DocumentType, TimelineEventType } from "@/lib/types";

export const CASE_STATUS_LABELS: Record<CaseStatus, string> = {
  DRAFT_CREATED: "Draft created",
  AWAITING_DOCTOR_REVIEW: "Awaiting doctor review",
  READY_TO_SUBMIT: "Ready to submit",
  SUBMITTED_TO_INSURER: "Submitted to insurer",
  INSURER_QUERY_RECEIVED: "Insurer query received",
  NEEDS_MORE_INFO: "Needs more information",
  APPROVED: "Approved",
  PARTIALLY_APPROVED: "Partially approved",
  DENIED: "Denied",
  CLAIM_SETTLED: "Claim settled",
};

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  DISCHARGE_SUMMARY: "Discharge summary",
  PRESCRIPTION: "Prescription",
  INVESTIGATION_REPORT: "Investigation report",
  LAB_REPORT: "Lab report",
  IMAGING_REPORT: "Imaging report",
  DOCTOR_NOTE: "Doctor note",
  ESTIMATE_SHEET: "Estimate sheet",
  INSURER_FORM: "Insurer form",
  ID_OR_POLICY: "ID / policy document",
  OTHER: "Other",
};

export const TIMELINE_EVENT_LABELS: Record<TimelineEventType, string> = {
  ADMISSION: "Admission",
  SYMPTOMS_NOTED: "Symptoms noted",
  DIAGNOSIS_ENTERED: "Diagnosis entered",
  LABS_UPLOADED: "Labs uploaded",
  TREATMENT_STARTED: "Treatment started",
  DISCHARGE_SUMMARY_UPLOADED: "Discharge summary uploaded",
  PRIOR_AUTH_SUBMITTED: "Prior auth submitted",
  INSURER_QUERY_RECEIVED: "Insurer query received",
  INSURER_RESPONSE: "Insurer response",
  CLAIM_COMPLETED: "Claim completed",
};
