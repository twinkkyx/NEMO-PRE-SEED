/** Full PA package persisted after forwarding desk route + physician sign-off workflow. */

export type PaPatientBlock = {
  name: string;
  age: string;
  gender: string;
  uhid: string;
};

export type PaPhysicalAttachment = {
  name: string;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
};

export const PA_ATTACHMENT_LABELS = [
  "Photo ID / insurance card copy",
  "Treating physician certificate / fitness where applicable",
  "Investigation reports (labs, imaging)",
  "Provisional diagnosis with ICD-10",
  "Estimated break-up of hospitalisation charges",
] as const;

export type PaSubmissionDetail = {
  id: string;
  ref: string;
  submittedAt: string;
  status: string;
  /** Chart attending when the package is filed (for physician matching). */
  treatingPhysicianName?: string;
  insurerName: string;
  tpaName: string;
  patient: PaPatientBlock;
  policyNumber: string;
  hospital: {
    name: string;
    address: string;
    phone: string;
  };
  admission: {
    type: "Planned" | "Emergency";
    date: string;
    expectedDays: string;
    roomCategory: string;
  };
  clinical: {
    diagnosis: string;
    icd10: string;
    presentingComplaints: string;
    durationOfAilment: string;
    relevantFindings: string;
    pastHistory: string;
  };
  patientCoverageSummary?: {
    decision: "likely_covered" | "partial_or_uncertain" | "not_covered_or_high_risk";
    summary: string;
    nextSteps: string[];
  };
  treatment: {
    lineOfTreatment: string;
    plannedProcedure: string;
    reasonForAdmission: string;
  };
  costEstimate: {
    roomRent: string;
    nursing: string;
    icu: string;
    ot: string;
    professionalFees: string;
    investigations: string;
    pharmacyConsumables: string;
    implants: string;
    total: string;
  };
  attachmentsChecklist: { label: string; included: boolean; files: PaPhysicalAttachment[] }[];
  justificationLetter: string;
};

const DETAIL_KEY = "nemoPaDetails";

export function loadPaDetailMap(): Record<string, PaSubmissionDetail> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(DETAIL_KEY);
    if (!raw) return {};
    const p = JSON.parse(raw) as Record<string, PaSubmissionDetail>;
    return p && typeof p === "object" ? p : {};
  } catch {
    return {};
  }
}

export function savePaDetail(detail: PaSubmissionDetail) {
  const map = loadPaDetailMap();
  map[detail.id] = detail;
  localStorage.setItem(DETAIL_KEY, JSON.stringify(map));
}

/** Cost / clinical blocks vary slightly by diagnosis for a realistic filled PA. */
export function buildPaSubmissionDetail(input: {
  id: string;
  ref: string;
  submittedAt: string;
  status?: string;
  treatingPhysicianName?: string;
  patientName: string;
  age: string;
  gender: string;
  uhid: string;
  diagnosis: string;
  reasonForPa: string;
  insurerName: string;
  policyNumber: string;
  tpaName: string;
  plannedProcedure: string;
  icd10: string;
  justificationLetter: string;
  patientCoverageSummary?: PaSubmissionDetail["patientCoverageSummary"];
  attachmentUploads?: Record<string, PaPhysicalAttachment[]>;
}): PaSubmissionDetail {
  const dx = input.diagnosis.toLowerCase();
  const presenting =
    dx.includes("gall") || dx.includes("chole")
      ? "Recurrent right upper quadrant pain, post-prandial nausea; no jaundice at presentation."
      : dx.includes("cabg") || dx.includes("coronary")
        ? "Progressive exertional chest tightness, dyspnea on exertion; risk factors documented."
        : dx.includes("append")
          ? "Right iliac fossa pain, fever, anorexia; clinical suspicion of acute appendicitis."
          : "Symptoms and findings per treating team; see attached clinical notes.";

  const findings =
    dx.includes("gall") || dx.includes("chole")
      ? "Ultrasound: gallstones with wall thickening; labs reviewed."
      : dx.includes("cabg") || dx.includes("coronary")
        ? "Angiography and echocardiography on file; cardiology recommendation documented."
        : dx.includes("append")
          ? "Clinical exam and imaging consistent with appendicitis; surgical opinion obtained."
          : "Investigations as per case file.";

  const lineOfTreatment =
    dx.includes("cabg") || dx.includes("coronary")
      ? "Surgical management — cardiac surgery pathway"
      : "Surgical management";

  const total =
    dx.includes("cabg") || dx.includes("coronary")
      ? "INR 6,85,000 (indicative package estimate)"
      : dx.includes("append")
        ? "INR 1,18,000 (indicative package estimate)"
        : "INR 1,52,000 (indicative package estimate)";

  const uploads = input.attachmentUploads ?? null;
  const attachmentsChecklist = PA_ATTACHMENT_LABELS.map((label) => {
    const files = uploads?.[label] ?? [];
    return {
      label,
      included: uploads ? files.length > 0 : true,
      files,
    };
  });

  return {
    id: input.id,
    ref: input.ref,
    submittedAt: input.submittedAt,
    status: input.status ?? "Forwarded to insurer",
    treatingPhysicianName: input.treatingPhysicianName,
    insurerName: input.insurerName,
    tpaName: input.tpaName,
    patient: {
      name: input.patientName,
      age: input.age,
      gender: input.gender,
      uhid: input.uhid,
    },
    policyNumber: input.policyNumber,
    hospital: {
      name: "City General Hospital",
      address: "100 Hospital Road, Bengaluru — 560001",
      phone: "+91 80 4000 2100",
    },
    admission: {
      type: "Planned",
      date: new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
      expectedDays: dx.includes("cabg") ? "7–10" : dx.includes("append") ? "2–3" : "2–4",
      roomCategory: "Single AC (as per entitlement)",
    },
    clinical: {
      diagnosis: input.diagnosis,
      icd10: input.icd10,
      presentingComplaints: presenting,
      durationOfAilment: "As documented in treating notes and reason for admission",
      relevantFindings: findings,
      pastHistory: "Diabetes / hypertension / cardiac history: as per intake form and EHR (nil significant unless noted in attachments).",
    },
    treatment: {
      lineOfTreatment,
      plannedProcedure: input.plannedProcedure,
      reasonForAdmission: input.reasonForPa,
    },
    patientCoverageSummary: input.patientCoverageSummary,
    costEstimate: {
      roomRent: dx.includes("cabg") ? "INR 1,40,000" : "INR 28,000",
      nursing: dx.includes("cabg") ? "INR 45,000" : "INR 12,000",
      icu: dx.includes("cabg") ? "INR 1,20,000" : "—",
      ot: dx.includes("cabg") ? "INR 1,85,000" : "INR 55,000",
      professionalFees: dx.includes("cabg") ? "INR 1,65,000" : "INR 38,000",
      investigations: "INR 22,000",
      pharmacyConsumables: "INR 48,000",
      implants: dx.includes("cabg") ? "As per use" : "—",
      total,
    },
    attachmentsChecklist,
    justificationLetter: input.justificationLetter,
  };
}

function builtInDemoPaDetail(id: string): PaSubmissionDetail | null {
  if (id === "PA2026123411") {
    return buildPaSubmissionDetail({
      id,
      ref: id,
      submittedAt: "12 Apr 2026, 10:22 am",
      status: "Ready for physician sign-off",
      treatingPhysicianName: "Dr. Arvind Menon",
      patientName: "Ananya Mehta",
      age: "34",
      gender: "Female",
      uhid: "UHID-DEMO-APPEND",
      diagnosis: "Appendicitis",
      reasonForPa: "Surgical management of acute appendicitis; insurer cashless PA.",
      insurerName: "HDFC Ergo",
      policyNumber: "HDFC-DEMO-1000",
      tpaName: "MediAssist",
      plannedProcedure: "Laparoscopic appendectomy",
      icd10: "K35.80",
      justificationLetter:
        "PRIOR AUTHORISATION — CLINICAL JUSTIFICATION\n\nPatient: Ananya Mehta\nProvisional diagnosis: Appendicitis (ICD-10 K35.80)\nProposed procedure: Laparoscopic appendectomy\n\nClinical presentation and investigations support acute appendicitis. The surgical team has documented indication and plan.\n\nWe request HDFC Ergo to authorise expedited surgical management.\n\nSurgical team",
    });
  }
  if (id === "PA2026121089") {
    return buildPaSubmissionDetail({
      id,
      ref: id,
      submittedAt: "11 Apr 2026, 06:41 pm",
      status: "Forwarded to insurer",
      treatingPhysicianName: "Dr. Meera Iyer",
      patientName: "R. Natarajan",
      age: "62",
      gender: "Male",
      uhid: "UHID-DEMO-CABG",
      diagnosis: "CABG",
      reasonForPa: "Elective coronary artery bypass grafting; cashless PA.",
      insurerName: "Star Health",
      policyNumber: "STAR-DEMO-9000",
      tpaName: "MediAssist",
      plannedProcedure: "CABG — on-pump",
      icd10: "I25.10",
      justificationLetter:
        "PRIOR AUTHORISATION — CLINICAL JUSTIFICATION\n\nPatient: R. Natarajan\nProvisional diagnosis: CABG (ICD-10 I25.10)\nProposed procedure: CABG — on-pump\n\nSignificant CAD with indication for surgical revascularisation per cardiology and CTVS.\n\nWe request Star Health to grant pre-authorisation for the proposed cardiac surgery.\n\nCardiology / CTVS team",
    });
  }
  return null;
}

export function getPaDetailById(id: string): PaSubmissionDetail | null {
  const map = loadPaDetailMap();
  return map[id] ?? builtInDemoPaDetail(id);
}
