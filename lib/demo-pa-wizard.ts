/** Deterministic demo data from hospital / MRN id (no real EHR). */

export type DemoPatientPreview = {
  hospitalRecordId: string;
  patientName: string;
  age: number;
  sex: string;
  uhid: string;
  admissionDate: string;
  ward: string;
  admittingDiagnosis: string;
  insurerName: string;
  attendingPhysician: string;
};

export type DemoPAPurpose = {
  headline: string;
  bullets: string[];
  guidelinePackId: string;
  guidelinePackLabel: string;
};

export type DemoPolicyCheck = {
  activePolicy: boolean;
  sufficientCoverage: boolean;
  procedureCovered: boolean;
  waitingPeriodPassed: boolean;
  copayPercent: number;
  roomRequested: "private" | "semi_private" | "general";
  roomCovered: boolean;
  hardStopReason: string | null;
  notes: string[];
};

export type DemoRequirementGap = {
  item: string;
  status: "present" | "missing";
  detail: string;
};

const NAMES = [
  "Ananya Krishnan",
  "Vikram Solanki",
  "Deepa Menon",
  "Rahul Bhattacharya",
  "Sunita Patil",
];

const WARDS = ["Medical ICU step-down", "General medicine — Ward B", "Respiratory unit", "Cardiology observation"];

const INSURERS = ["Star Health", "ICICI Lombard", "Care Health", "Niva Bupa"];

const DX = [
  "Community-acquired pneumonia — moderate",
  "Acute gastroenteritis with dehydration",
  "Unstable angina — observation and optimisation",
  "Cellulitis — IV antibiotics",
  "Acute asthma exacerbation",
];


function seed(hospitalRecordId: string): number {
  const s = hospitalRecordId.trim();
  let n = 0;
  for (let i = 0; i < s.length; i++) n = (n + s.charCodeAt(i) * (i + 1)) % 100000;
  return n || 1;
}

export function buildDemoPatientPreview(hospitalRecordId: string): DemoPatientPreview {
  const hid = hospitalRecordId.trim();
  const n = seed(hid);
  const uhid = `UHID-AUTO-${hid.replace(/\W/g, "").toUpperCase().slice(0, 10) || "UNKNOWN"}`;
  const name = NAMES[n % NAMES.length]!;
  const age = 28 + (n % 52);
  const sex = n % 2 === 0 ? "Female" : "Male";
  const ward = WARDS[n % WARDS.length]!;
  const dx = DX[n % DX.length]!;
  const insurer = INSURERS[n % INSURERS.length]!;
  const admit = new Date();
  admit.setDate(admit.getDate() - (3 + (n % 5)));

  return {
    hospitalRecordId: hid,
    patientName: name,
    age,
    sex,
    uhid,
    admissionDate: admit.toISOString().slice(0, 10),
    ward,
    admittingDiagnosis: dx,
    insurerName: insurer,
    attendingPhysician: "Dr. Arvind Menon",
  };
}

export function buildDemoPAPurpose(hospitalRecordId: string): DemoPAPurpose {
  const n = seed(hospitalRecordId.trim());
  const insurer = INSURERS[n % INSURERS.length]!;
  return {
    headline: `Planned admission: laparoscopic cholecystectomy (gallbladder removal) — Tuesday`,
    bullets: [
      "Primary diagnosis: symptomatic gallstones with recurrent biliary colic",
      "Planned procedure: laparoscopic cholecystectomy",
      "Expected stay: short-stay surgical admission",
    ],
    guidelinePackId: `PA-LAP-CHOL-${2024 + (n % 3)}-${(n % 12) + 1}`,
    guidelinePackLabel: `${insurer} — gallbladder surgery PA checklist`,
  };
}

export function pickClinicalDiagnosis(): string {
  return "Symptomatic cholelithiasis (gallstones) with recurrent biliary pain";
}

export function pickInsurerName(hospitalRecordId: string): string {
  return INSURERS[seed(hospitalRecordId.trim()) % INSURERS.length]!;
}

export function codeMappingForDemo(hospitalRecordId: string): {
  icd10Primary: string;
  icd10Secondary: string;
  cptProcedural: string;
  hospitalTariff: string;
} {
  const n = seed(hospitalRecordId.trim());
  return {
    icd10Primary: "K80.20 — Calculus of gallbladder without cholecystitis, without obstruction",
    icd10Secondary: n % 2 === 0 ? "E11.9 — Type 2 diabetes mellitus without complications" : "I10 — Essential hypertension",
    cptProcedural: "47562 — Laparoscopy, surgical; cholecystectomy",
    hospitalTariff: "SURG-LAP-CHOL-STANDARD",
  };
}

export function buildDemoPolicyCheck(hospitalRecordId: string): DemoPolicyCheck {
  const n = seed(hospitalRecordId.trim());
  const copayPercent = n % 2 === 0 ? 10 : 0;
  const roomRequested: DemoPolicyCheck["roomRequested"] = n % 3 === 0 ? "private" : n % 3 === 1 ? "semi_private" : "general";
  const roomCovered = roomRequested !== "private";
  const waitingPeriodPassed = true;
  const procedureCovered = true;
  const activePolicy = true;
  const sufficientCoverage = true;
  const hardStopReason = !waitingPeriodPassed ? "Waiting period not completed for gallstone surgery." : null;
  const notes: string[] = [];
  if (copayPercent > 0) notes.push(`Co-payment applies: ${copayPercent}% patient share.`);
  if (!roomCovered) notes.push("Private room exceeds entitlement; differential may be patient-pay.");
  return {
    activePolicy,
    sufficientCoverage,
    procedureCovered,
    waitingPeriodPassed,
    copayPercent,
    roomRequested,
    roomCovered,
    hardStopReason,
    notes,
  };
}

export function buildDemoRequirementGaps(): DemoRequirementGap[] {
  return [
    { item: "Ultrasound confirming gallstones", status: "present", detail: "Present — 1 week old" },
    { item: "Recent blood tests within 7 days", status: "present", detail: "Present — 3 days old" },
    { item: "Surgeon note recommending surgery", status: "missing", detail: "Not uploaded yet" },
    { item: "Pre-anaesthesia checkup report", status: "missing", detail: "Pending — schedule 2 days pre-admission" },
    { item: "Proof of failed conservative management", status: "present", detail: "Present in referral letter" },
  ];
}
