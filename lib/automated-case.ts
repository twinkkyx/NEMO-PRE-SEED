import type { PatientCaseDetail, MockActivity, MockAIDraft, MockDocument, MockStructuredField, TimelineEvent } from "@/lib/types";
import { DEMO_USERS } from "@/lib/auth-users";
import {
  buildDemoPatientPreview,
  buildDemoPAPurpose,
  pickClinicalDiagnosis,
  codeMappingForDemo,
  buildDemoPolicyCheck,
  buildDemoRequirementGaps,
} from "@/lib/demo-pa-wizard";

const doctor = DEMO_USERS.find((u) => u.role === "doctor")!;

function isoHoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}

/** Full case after wizard confirmations — EHR + insurer + codes narrative (demo). */
export function buildAutomatedPACase(hospitalRecordId: string, createdById: string): PatientCaseDetail {
  const hid = hospitalRecordId.trim();
  const id = `pa-demo-${crypto.randomUUID()}`;
  const preview = buildDemoPatientPreview(hid);
  const purpose = buildDemoPAPurpose(hid);
  const diagnosis = pickClinicalDiagnosis();
  const codes = codeMappingForDemo(hid);
  const policy = buildDemoPolicyCheck(hid);
  const gaps = buildDemoRequirementGaps();
  const now = new Date().toISOString();
  const submissionRef = `STAR-PA-${new Date().getFullYear()}-${id.slice(-6).toUpperCase()}`;

  const timeline: TimelineEvent[] = [
    {
      id: `${id}-tl-1`,
      eventType: "ADMISSION",
      occurredAt: isoHoursAgo(72),
      title: "Admission (EHR)",
      detail: `Record ${hid} — ${preview.ward}`,
    },
    {
      id: `${id}-tl-2`,
      eventType: "DIAGNOSIS_ENTERED",
      occurredAt: isoHoursAgo(70),
      title: "Diagnosis in chart",
      detail: diagnosis,
    },
    {
      id: `${id}-tl-3`,
      eventType: "LABS_UPLOADED",
      occurredAt: isoHoursAgo(68),
      title: "Labs & imaging indexed",
      detail: "Linked to encounter (demo)",
    },
    {
      id: `${id}-tl-4`,
      eventType: "TREATMENT_STARTED",
      occurredAt: isoHoursAgo(66),
      title: "Active treatment orders",
      detail: "Order set matches PA scope (demo)",
    },
    {
      id: `${id}-tl-5`,
      eventType: "DISCHARGE_SUMMARY_UPLOADED",
      occurredAt: isoHoursAgo(12),
      title: "Discharge / progress note",
      detail: "Parsed for PA packet (demo)",
    },
    {
      id: `${id}-tl-6`,
      eventType: "PRIOR_AUTH_SUBMITTED",
      occurredAt: now,
      title: "Final check complete",
      detail: "QA score 92/100 (amber) — missing surgeon note + PAC report flagged",
    },
    {
      id: `${id}-tl-7`,
      eventType: "PRIOR_AUTH_SUBMITTED",
      occurredAt: now,
      title: "Submitted to insurer portal",
      detail: `Reference ${submissionRef}; SMS sent to patient (demo)`,
    },
  ];

  const guidelineSnippet = `Checklist ${purpose.guidelinePackId}: ${purpose.bullets.slice(0, 2).join(" · ")} — mapped to chart documents for record ${hid} (demo).`;

  const documents: MockDocument[] = [
    {
      id: `${id}-doc-1`,
      fileName: `discharge_${hid.replace(/\W/g, "_")}.pdf`,
      fileUrl: "#demo",
      documentType: "DISCHARGE_SUMMARY",
      extractedText: `Discharge summary — MRN ${hid}. Patient: ${preview.patientName}, ${preview.age}/${preview.sex}. ${diagnosis}. LOS and treatment per EMR (demo extraction).`,
      uploadedById: createdById,
      uploadedAt: isoHoursAgo(12),
    },
    {
      id: `${id}-doc-2`,
      fileName: `labs_${hid.replace(/\W/g, "_")}.pdf`,
      fileUrl: "#demo",
      documentType: "LAB_REPORT",
      extractedText: "Hb 10.2 g/dL (low), WBC 11,000/cumm (mildly elevated), report date 3 days ago.",
      uploadedById: createdById,
      uploadedAt: isoHoursAgo(68),
    },
    {
      id: `${id}-doc-3`,
      fileName: `insurer_guideline_matrix_${purpose.guidelinePackId}.pdf`,
      fileUrl: "#demo",
      documentType: "INSURER_FORM",
      extractedText: `${guidelineSnippet} Missing: surgeon note + PAC report.`,
      uploadedById: createdById,
      uploadedAt: now,
    },
    {
      id: `${id}-doc-4`,
      fileName: `md_necessity_letter_draft.docx`,
      fileUrl: "#demo",
      documentType: "DOCTOR_NOTE",
      extractedText: `Formal medical necessity letter (draft) — references ${purpose.guidelinePackLabel}. Cites inpatient course, response to therapy, and failure of less intensive setting where applicable (demo).`,
      uploadedById: createdById,
      uploadedAt: now,
    },
  ];

  const structuredFields: MockStructuredField[] = [
    {
      id: `${id}-sf-1`,
      fieldName: "Hospital / MRN ID",
      fieldValue: hid,
      confidenceScore: 1,
      sourceDocumentId: `${id}-doc-1`,
      updatedById: createdById,
      updatedAt: now,
    },
    {
      id: `${id}-sf-2`,
      fieldName: "Primary diagnosis (ICD-10-CM)",
      fieldValue: codes.icd10Primary,
      confidenceScore: 0.91,
      sourceDocumentId: `${id}-doc-1`,
      updatedById: createdById,
      updatedAt: now,
    },
    {
      id: `${id}-sf-3`,
      fieldName: "Secondary diagnosis (ICD-10-CM)",
      fieldValue: codes.icd10Secondary,
      confidenceScore: 0.84,
      sourceDocumentId: `${id}-doc-1`,
      updatedById: createdById,
      updatedAt: now,
    },
    {
      id: `${id}-sf-4`,
      fieldName: "CPT / procedure (representative)",
      fieldValue: codes.cptProcedural,
      confidenceScore: 0.79,
      sourceDocumentId: `${id}-doc-2`,
      updatedById: createdById,
      updatedAt: now,
    },
    {
      id: `${id}-sf-5`,
      fieldName: "Hospital billing / tariff code",
      fieldValue: codes.hospitalTariff,
      confidenceScore: 0.88,
      sourceDocumentId: `${id}-doc-1`,
      updatedById: createdById,
      updatedAt: now,
    },
    {
      id: `${id}-sf-6`,
      fieldName: "Insurer guideline pack",
      fieldValue: purpose.guidelinePackLabel,
      confidenceScore: 0.93,
      sourceDocumentId: `${id}-doc-3`,
      updatedById: createdById,
      updatedAt: now,
    },
    {
      id: `${id}-sf-7`,
      fieldName: "Policy pre-check summary",
      fieldValue: `active=${policy.activePolicy}; waiting_period_passed=${policy.waitingPeriodPassed}; copay=${policy.copayPercent}%`,
      confidenceScore: 0.97,
      sourceDocumentId: `${id}-doc-3`,
      updatedById: createdById,
      updatedAt: now,
    },
  ];

  const bulletsText = purpose.bullets.map((b) => `- ${b}`).join("\n");

  const draftContent = `### Patient Summary
**${preview.patientName}**, ${preview.age} y, ${preview.sex}. Hospital record **${hid}** / **${preview.uhid}**. Admitted **${preview.admissionDate}** — ${preview.ward}. Attending: ${preview.attendingPhysician}.  
*Source: simulated EHR pull after TPA confirmation (demo).*

### Diagnosis (chart)
- Primary: ${codes.icd10Primary}
- Comorbidity 1: E11.9 — Type 2 diabetes mellitus without complications
- Comorbidity 2: I10 — Essential hypertension

### Prior authorization scope (confirmed by TPA)
${purpose.headline}

${bulletsText}

### Insurer guideline alignment
Applied **${purpose.guidelinePackLabel}** (${purpose.guidelinePackId}). Required elements cross-checked against documents pulled from the chart (discharge/progress, labs, orders). **Demo only** — verify against live payer portal and medical director policy.

### Medical necessity (letter draft)
Inpatient management and items listed above are **medically necessary** given the documented course, investigations, and response to therapy described in the attached clinical notes. Language formalized for payer submission; **treating physician must review and sign**.

### Supporting evidence (EHR-linked, demo)
- Discharge / summary and lab bundle for **${hid}**
- Guideline coverage matrix excerpt (attached)
- Draft necessity letter referencing the same encounter

### Code translation (for billing & PA forms)
| Layer | Mapped value (demo) |
|-------|---------------------|
| ICD-10-CM (primary) | ${codes.icd10Primary} |
| ICD-10-CM (secondary) | ${codes.icd10Secondary} |
| CPT (illustrative) | ${codes.cptProcedural} |
| Hospital tariff / package | ${codes.hospitalTariff} |

*Mappings are illustrative for the prototype; production must use certified coding workflow.*

### Missing information
- Surgeon recommendation note (missing)
- Pre-anaesthesia checkup report (pending)
- Signed **attending attestation** on final letter`;

  const aiDrafts: MockAIDraft[] = [
    {
      id: `${id}-aid-1`,
      version: 1,
      draftType: "PRIOR_AUTH",
      content: draftContent,
      status: "DRAFT",
      createdById,
      updatedAt: now,
    },
  ];

  const activities: MockActivity[] = [
    {
      id: `${id}-act-1`,
      userId: createdById,
      actionType: "DEMO_WIZARD_CONFIRMED",
      note: `Patient ${hid} confirmed; PA scope confirmed; NeMo assembly run (demo)`,
      oldValue: null,
      newValue: null,
      createdAt: now,
    },
    {
      id: `${id}-act-2`,
      userId: createdById,
      actionType: "POLICY_CHECK",
      note: policy.notes.join(" | ") || "No policy exceptions.",
      oldValue: null,
      newValue: null,
      createdAt: now,
    },
    {
      id: `${id}-act-3`,
      userId: createdById,
      actionType: "REQUIREMENT_GAPS",
      note: gaps.filter((g) => g.status === "missing").map((g) => g.item).join(" | "),
      oldValue: null,
      newValue: null,
      createdAt: now,
    },
    {
      id: `${id}-act-4`,
      userId: createdById,
      actionType: "SUBMISSION",
      note: `Submitted to insurer. Reference ${submissionRef}. Patient SMS sent.`,
      oldValue: "READY_TO_SUBMIT",
      newValue: "SUBMITTED_TO_INSURER",
      createdAt: now,
    },
  ];

  return {
    id,
    patientName: preview.patientName,
    age: preview.age,
    sex: preview.sex,
    hospitalId: "CGH-IPD",
    uhid: preview.uhid,
    doctorId: doctor.id,
    doctorName: preview.attendingPhysician,
    insurerName: preview.insurerName,
    policyNumber: null,
    diagnosis,
    admissionDate: preview.admissionDate,
    dischargeDate: isoHoursAgo(12).slice(0, 10),
    requestedItem: purpose.bullets[0] ?? `Inpatient PA — ${diagnosis} (demo)`,
    currentStatus: "SUBMITTED_TO_INSURER",
    createdById,
    createdAt: now,
    updatedAt: now,
    timeline,
    documents,
    structuredFields,
    aiDrafts,
    activities,
    demoAutomated: true,
    demoHospitalRecordId: hid,
  };
}
