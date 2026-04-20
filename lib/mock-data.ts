import type { PatientCaseDetail, CaseListRow, CaseStatus, MockUser } from "@/lib/types";
import { DEMO_USERS } from "@/lib/auth-users";
import { getDynamicCases } from "@/lib/case-store";

const doctor = DEMO_USERS.find((u) => u.role === "doctor")!;
const tpa = DEMO_USERS.find((u) => u.email === "tpa@nemo.demo")!;

function allCases(): PatientCaseDetail[] {
  return [...getDynamicCases(), ...staticCases];
}

/** PAs already sent to insurer (or terminal outcome) — TPA “history” list. */
const SUBMITTED_PA_STATUSES: CaseStatus[] = [
  "SUBMITTED_TO_INSURER",
  "INSURER_QUERY_RECEIVED",
  "NEEDS_MORE_INFO",
  "APPROVED",
  "PARTIALLY_APPROVED",
  "DENIED",
  "CLAIM_SETTLED",
];

const draftContent = `### Patient Summary
Male, 58 years, admitted with **shortness of breath and pedal oedema**. History of Type 2 diabetes mellitus. Insurance ID on file; UHID as per case record.

### Diagnosis
- Primary: Acute decompensated heart failure
- Secondary: Type 2 diabetes mellitus (controlled)

### Clinical Justification
Patient presented with progressive dyspnoea NYHA class III and bilateral pitting oedema. Clinical examination and investigations supported volume overload with reduced cardiac output. Inpatient management including diuretic therapy, monitoring, and optimisation of GDMT was **medically necessary** to stabilise the patient and reduce readmission risk.

### Supporting Evidence
- **missing information** — attach latest BNP / echo summary if available in chart
- Nursing notes: response to IV diuretics (see uploaded doctor notes)
- Lab trend: renal panel monitored during stay (full values in lab PDF)

### Requested Approval
Inpatient medical management for acute heart failure including diuretic therapy and monitoring — **length of stay as per attached discharge summary**.

### Missing Information
- Formal echo report PDF not uploaded
- Insurer-specific PA form pages 2–3 not signed`;

const staticCases: PatientCaseDetail[] = [
  {
    id: "case_001",
    patientName: "Rajesh Kumar",
    age: 58,
    sex: "Male",
    hospitalId: "CGH-IPD",
    uhid: "UHID-2024-88912",
    doctorId: doctor.id,
    doctorName: doctor.name,
    insurerName: "Star Health",
    policyNumber: "SH-PA-778821",
    diagnosis: "Acute decompensated heart failure; T2DM",
    admissionDate: "2026-03-28",
    dischargeDate: "2026-04-02",
    requestedItem: "Inpatient PA — medical management 5 days",
    currentStatus: "AWAITING_DOCTOR_REVIEW",
    createdById: tpa.id,
    createdAt: "2026-03-28T06:20:00.000Z",
    updatedAt: "2026-04-09T11:00:00.000Z",
    timeline: [
      {
        id: "tl_1",
        eventType: "ADMISSION",
        occurredAt: "2026-03-28T06:30:00.000Z",
        title: "Admission",
        detail: "Emergency — dyspnoea",
      },
      {
        id: "tl_2",
        eventType: "SYMPTOMS_NOTED",
        occurredAt: "2026-03-28T07:00:00.000Z",
        title: "Symptoms documented",
        detail: "Orthopnoea, bilateral oedema",
      },
      {
        id: "tl_3",
        eventType: "DIAGNOSIS_ENTERED",
        occurredAt: "2026-03-28T09:15:00.000Z",
        title: "Working diagnosis",
        detail: "ADHF",
      },
      {
        id: "tl_4",
        eventType: "LABS_UPLOADED",
        occurredAt: "2026-03-28T10:00:00.000Z",
        title: "Labs available",
        detail: "CBC, renal panel, troponin",
      },
      {
        id: "tl_5",
        eventType: "TREATMENT_STARTED",
        occurredAt: "2026-03-28T11:00:00.000Z",
        title: "IV diuretics initiated",
      },
      {
        id: "tl_6",
        eventType: "DISCHARGE_SUMMARY_UPLOADED",
        occurredAt: "2026-04-02T16:00:00.000Z",
        title: "Discharge summary uploaded",
      },
    ],
    documents: [
      {
        id: "doc_1",
        fileName: "discharge_summary_case_001.pdf",
        fileUrl: "/samples/discharge_summary_case_001.pdf",
        documentType: "DISCHARGE_SUMMARY",
        extractedText:
          "Patient Rajesh Kumar, 58/M, admitted 28/03/2026 with breathlessness. Diagnosis: ADHF. Treated with IV furosemide, ACE inhibitor titration. Discharged stable 02/04/2026. Follow-up cardiology in 1 week.",
        uploadedById: tpa.id,
        uploadedAt: "2026-04-02T16:05:00.000Z",
      },
      {
        id: "doc_2",
        fileName: "labs_28mar.pdf",
        fileUrl: "/samples/labs_28mar.pdf",
        documentType: "LAB_REPORT",
        extractedText:
          "Haemoglobin 13.1 g/dL. Creatinine 1.1 mg/dL. BNP — **missing information** (value not OCR'd; manual entry required).",
        uploadedById: tpa.id,
        uploadedAt: "2026-03-28T10:02:00.000Z",
      },
    ],
    structuredFields: [
      {
        id: "sf_1",
        fieldName: "Primary diagnosis (ICD hint)",
        fieldValue: "I50.9 — Heart failure, unspecified",
        confidenceScore: 0.72,
        sourceDocumentId: "doc_1",
        updatedById: tpa.id,
        updatedAt: "2026-04-02T16:10:00.000Z",
      },
      {
        id: "sf_2",
        fieldName: "Length of stay (days)",
        fieldValue: "5",
        confidenceScore: 0.95,
        sourceDocumentId: "doc_1",
        updatedById: tpa.id,
        updatedAt: "2026-04-02T16:10:00.000Z",
      },
    ],
    aiDrafts: [
      {
        id: "aid_1",
        version: 1,
        draftType: "PRIOR_AUTH",
        content: draftContent,
        status: "DRAFT",
        createdById: tpa.id,
        updatedAt: "2026-04-09T10:30:00.000Z",
      },
    ],
    activities: [
      {
        id: "act_1",
        userId: tpa.id,
        actionType: "CASE_CREATED",
        note: null,
        oldValue: null,
        newValue: null,
        createdAt: "2026-03-28T06:20:00.000Z",
      },
      {
        id: "act_2",
        userId: tpa.id,
        actionType: "STATUS_CHANGED",
        note: "Documents complete for PA draft",
        oldValue: "DRAFT_CREATED",
        newValue: "AWAITING_DOCTOR_REVIEW",
        createdAt: "2026-04-09T11:00:00.000Z",
      },
    ],
  },
  {
    id: "case_002",
    patientName: "Lakshmi Iyer",
    age: 67,
    sex: "Female",
    hospitalId: "CGH-IPD",
    uhid: "UHID-2025-44102",
    doctorId: doctor.id,
    doctorName: doctor.name,
    insurerName: "ICICI Lombard",
    policyNumber: null,
    diagnosis: "Community-acquired pneumonia",
    admissionDate: "2026-04-05",
    dischargeDate: null,
    requestedItem: "Injectable antibiotic coverage — PA pending",
    currentStatus: "SUBMITTED_TO_INSURER",
    createdById: tpa.id,
    createdAt: "2026-04-05T08:00:00.000Z",
    updatedAt: "2026-04-08T14:22:00.000Z",
    timeline: [
      {
        id: "tl_c2_1",
        eventType: "ADMISSION",
        occurredAt: "2026-04-05T08:30:00.000Z",
        title: "Admission",
        detail: "Fever, cough",
      },
      {
        id: "tl_c2_2",
        eventType: "PRIOR_AUTH_SUBMITTED",
        occurredAt: "2026-04-08T14:20:00.000Z",
        title: "Prior auth package submitted",
        detail: "Email to forwarding desk",
      },
    ],
    documents: [],
    structuredFields: [],
    aiDrafts: [],
    activities: [
      {
        id: "act_c2_1",
        userId: tpa.id,
        actionType: "STATUS_CHANGED",
        note: null,
        oldValue: "READY_TO_SUBMIT",
        newValue: "SUBMITTED_TO_INSURER",
        createdAt: "2026-04-08T14:22:00.000Z",
      },
    ],
  },
  {
    id: "case_003",
    patientName: "Mohammed Faizal",
    age: 44,
    sex: "Male",
    hospitalId: "CGH-IPD",
    uhid: "UHID-2026-10293",
    doctorId: doctor.id,
    doctorName: doctor.name,
    insurerName: "Care Health",
    policyNumber: "CH-992031",
    diagnosis: "Acute pancreatitis (mild)",
    admissionDate: "2026-03-10",
    dischargeDate: "2026-03-18",
    requestedItem: "Claim — surgical/medical charges",
    currentStatus: "DENIED",
    createdById: tpa.id,
    createdAt: "2026-03-10T09:00:00.000Z",
    updatedAt: "2026-04-01T09:00:00.000Z",
    timeline: [
      {
        id: "tl_c3_1",
        eventType: "CLAIM_COMPLETED",
        occurredAt: "2026-04-01T09:00:00.000Z",
        title: "Claim outcome recorded",
        detail: "Denied — documentation",
      },
    ],
    documents: [],
    structuredFields: [],
    aiDrafts: [],
    activities: [
      {
        id: "act_c3_1",
        userId: tpa.id,
        actionType: "STATUS_CHANGED",
        note: "Insurer: lack of pre-auth for ERCP",
        oldValue: "SUBMITTED_TO_INSURER",
        newValue: "DENIED",
        createdAt: "2026-04-01T09:00:00.000Z",
      },
    ],
  },
  {
    id: "case_004",
    patientName: "Ananya Sen",
    age: 29,
    sex: "Female",
    hospitalId: "CGH-IPD",
    uhid: "UHID-2026-22001",
    doctorId: doctor.id,
    doctorName: doctor.name,
    insurerName: "Star Health",
    policyNumber: "SH-PA-991200",
    diagnosis: "Typhoid fever with dehydration",
    admissionDate: "2026-04-07",
    dischargeDate: null,
    requestedItem: "Medical management — IV fluids and antibiotics",
    currentStatus: "INSURER_QUERY_RECEIVED",
    createdById: tpa.id,
    createdAt: "2026-04-07T11:00:00.000Z",
    updatedAt: "2026-04-09T08:15:00.000Z",
    timeline: [
      {
        id: "tl_c4_1",
        eventType: "INSURER_QUERY_RECEIVED",
        occurredAt: "2026-04-09T08:15:00.000Z",
        title: "Query: blood culture report",
      },
    ],
    documents: [],
    structuredFields: [],
    aiDrafts: [],
    activities: [],
  },
];

export function listCaseRows(): CaseListRow[] {
  return allCases().map((c) => ({
    id: c.id,
    patientName: c.patientName,
    patientHospitalId: c.demoHospitalRecordId ?? c.uhid,
    diagnosis: c.diagnosis,
    insurerName: c.insurerName,
    doctorName: c.doctorName,
    currentStatus: c.currentStatus,
    updatedAt: c.updatedAt,
    admissionDate: c.admissionDate,
    dischargeDate: c.dischargeDate,
  }));
}

export function listSubmittedPARows(): CaseListRow[] {
  return listCaseRows()
    .filter((r) => SUBMITTED_PA_STATUSES.includes(r.currentStatus))
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function listReadyToSubmitPARows(): CaseListRow[] {
  return listCaseRows()
    .filter((r) => r.currentStatus === "READY_TO_SUBMIT")
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function getCaseById(id: string): PatientCaseDetail | undefined {
  return allCases().find((c) => c.id === id);
}

export function getDashboardStats() {
  const cases = allCases();
  const today = new Date().toISOString().slice(0, 10);
  const active = cases.filter((c) =>
    ["DRAFT_CREATED", "AWAITING_DOCTOR_REVIEW", "READY_TO_SUBMIT", "SUBMITTED_TO_INSURER", "INSURER_QUERY_RECEIVED", "NEEDS_MORE_INFO"].includes(
      c.currentStatus,
    ),
  ).length;
  const awaitingReview = cases.filter((c) => c.currentStatus === "AWAITING_DOCTOR_REVIEW").length;
  const submittedToday = cases.filter(
    (c) => c.updatedAt.startsWith(today) && c.currentStatus === "SUBMITTED_TO_INSURER",
  ).length;
  const approvals = cases.filter((c) => c.currentStatus === "APPROVED" || c.currentStatus === "CLAIM_SETTLED").length;
  const denials = cases.filter((c) => c.currentStatus === "DENIED").length;
  const stalled = cases.filter((c) => {
    const days = (Date.now() - new Date(c.updatedAt).getTime()) / (1000 * 60 * 60 * 24);
    return days > 5 && ["SUBMITTED_TO_INSURER", "INSURER_QUERY_RECEIVED", "NEEDS_MORE_INFO"].includes(c.currentStatus);
  }).length;

  return {
    totalActiveCases: active,
    awaitingReview,
    submittedToday,
    approvals,
    denials,
    stalledCases: stalled,
  };
}

export function resolveUserName(userId: string): string {
  const u = DEMO_USERS.find((x: MockUser) => x.id === userId);
  return u?.name ?? userId;
}
