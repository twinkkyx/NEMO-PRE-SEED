/** Full PA package persisted after “Submit to insurer” for dashboard drill-down. */

export type PaPatientBlock = {
  name: string;
  age: string;
  gender: string;
  uhid: string;
};

export type PaSubmissionDetail = {
  id: string;
  ref: string;
  submittedAt: string;
  status: string;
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
  attachmentsChecklist: { label: string; included: boolean }[];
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

export function getPaDetailById(id: string): PaSubmissionDetail | null {
  const map = loadPaDetailMap();
  return map[id] ?? null;
}

/** Cost / clinical blocks vary slightly by diagnosis for a realistic filled PA. */
export function buildPaSubmissionDetail(input: {
  id: string;
  ref: string;
  submittedAt: string;
  status?: string;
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

  return {
    id: input.id,
    ref: input.ref,
    submittedAt: input.submittedAt,
    status: input.status ?? "Sent to insurer",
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
    attachmentsChecklist: [
      { label: "Photo ID / insurance card copy", included: true },
      { label: "Treating physician certificate / fitness where applicable", included: true },
      { label: "Investigation reports (labs, imaging)", included: true },
      { label: "Provisional diagnosis with ICD-10", included: true },
      { label: "Estimated break-up of hospitalisation charges", included: true },
    ],
    justificationLetter: input.justificationLetter,
  };
}
