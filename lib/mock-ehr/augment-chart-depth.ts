/**
 * Deepens every mock {@link EhrPatient} with additional labs, vitals, notes, orders, meds,
 * documents (when the chart is still thin), and socio-demographic blocks — applied once at data load.
 */
import type {
  EhrDocKind,
  EhrDocument,
  EhrLabResult,
  EhrMedicationOrder,
  EhrOrderLine,
  EhrPatient,
  EhrSpecialistNote,
  EhrVitalSignSet,
} from "@/lib/mock-ehr/types";
import { hashUhid, resolveAnthropometricsForPatient } from "@/lib/mock-ehr/patient-anthropometrics";

function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T12:00:00.000Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const EXTRA_LAB_PANELS = [
  "ABG — room air",
  "Urinalysis + microscopy",
  "Lipid panel + ApoB",
  "Iron studies + ferritin",
  "Vitamin B12 + folate",
  "Pro-BNP / NT-proBNP",
  "HbA1c (if not on file ≤90d)",
  "Coagulation screen (repeat)",
  "Thyroid function panel",
  "Magnesium + phosphate",
] as const;

const EXTRA_ORDER_LINES = [
  "Nursing admission bundle + falls / pressure injury risk screen",
  "VTE prophylaxis per hospital protocol (pharmacy verified)",
  "Glycaemic monitoring AC/HS while inpatient",
  "Diet — house diet / diabetic / soft per tolerance",
  "Case management — estimated LOS + disposition planning",
  "Pharmacy reconciliation within 24h of admission",
  "Physiotherapy assessment when mobilisation criteria met",
  "Interpreter services if indicated — language flag on chart",
] as const;

const EXTRA_MEDS = [
  { name: "Omeprazole", route: "PO", dose: "20 mg OD" },
  { name: "Multivitamin", route: "PO", dose: "1 tab OD" },
  { name: "Ondansetron", route: "PO", dose: "4 mg PRN nausea" },
  { name: "Docusate sodium", route: "PO", dose: "100 mg BD" },
  { name: "Lorazepam", route: "PO", dose: "0.5 mg PRN anxiety" },
  { name: "Furosemide", route: "PO", dose: "20 mg OD" },
  { name: "Spironolactone", route: "PO", dose: "25 mg OD" },
  { name: "Vitamin D3", route: "PO", dose: "60k IU weekly" },
] as const;

const FAMILY_SNIPPETS = [
  "Mother — type 2 diabetes mellitus",
  "Father — ischaemic heart disease",
  "No known hereditary cancer syndromes",
  "Sibling — hypertension",
  "Negative for sudden cardiac death <50y in family",
  "Family unavailable for detailed history — patient best historian",
] as const;

const BLOOD_GROUPS = ["O+", "A+", "B+", "AB+", "O-", "A-", "B-", "AB-"] as const;

function existingMedNamesLower(p: EhrPatient): Set<string> {
  return new Set((p.medications ?? []).map((m) => m.name.toLowerCase()));
}

const EXTRA_MEDS_NOT_FOR_CHILDREN = new Set(
  ["lorazepam", "furosemide", "spironolactone", "omeprazole"].map((s) => s.toLowerCase()),
);

function pickExtraMeds(p: EhrPatient, h: number, n: number): EhrMedicationOrder[] {
  const taken = existingMedNamesLower(p);
  const out: EhrMedicationOrder[] = [];
  let i = 0;
  let k = h % EXTRA_MEDS.length;
  while (out.length < n && i < EXTRA_MEDS.length * 2) {
    const m = EXTRA_MEDS[k % EXTRA_MEDS.length]!;
    if (p.age < 12 && EXTRA_MEDS_NOT_FOR_CHILDREN.has(m.name.toLowerCase())) {
      k += 1;
      i += 1;
      continue;
    }
    if (!taken.has(m.name.toLowerCase())) {
      taken.add(m.name.toLowerCase());
      out.push({
        name: m.name,
        route: m.route,
        dose: m.dose,
        started: p.admissionDate,
        status: "active",
      });
    }
    k += 1;
    i += 1;
  }
  return out;
}

function buildExtraLabs(p: EhrPatient, h: number): EhrLabResult[] {
  const out: EhrLabResult[] = [];
  const existing = new Set(p.labs.map((l) => l.panel.toLowerCase()));
  for (let i = 0; i < 4; i++) {
    const panel = EXTRA_LAB_PANELS[(h + i * 3) % EXTRA_LAB_PANELS.length]!;
    if (existing.has(panel.toLowerCase())) continue;
    existing.add(panel.toLowerCase());
    out.push({
      panel,
      collectedAt: addDays(p.admissionDate, -i),
      impression: "Auto-filed mock result — values in range for screening unless otherwise noted in attending summary.",
    });
  }
  return out;
}

function buildExtraVitals(p: EhrPatient, h: number): EhrVitalSignSet[] {
  const base = p.admissionDate;
  const hours = [6, 12, 18, 22];
  const pediatric = p.age <= 12;
  const teen = p.age >= 13 && p.age <= 17;
  const systolicBase = pediatric ? 96 : teen ? 108 : 118;
  const diastolicBase = pediatric ? 58 : teen ? 66 : 72;
  const hrBase = pediatric ? 86 : teen ? 76 : 64;
  const rrBase = pediatric ? 18 : teen ? 16 : 14;
  const spo2Base = 96;
  return hours.map((hr, i) => ({
    at: `${addDays(base, i > 2 ? 1 : 0)}T${String(hr).padStart(2, "0")}:15:00`,
    bp: `${systolicBase + ((h + i * 5) % 16)}/${diastolicBase + ((h + i) % 10)}`,
    hr: hrBase + ((h + i * 7) % (pediatric ? 24 : teen ? 22 : 20)),
    spo2: spo2Base + ((h + i) % 4),
    tempC: 36.4 + ((h + i) % 8) / 10,
    rr: rrBase + ((h + i) % (pediatric ? 7 : teen ? 6 : 5)),
  }));
}

function buildExtraNotes(p: EhrPatient, h: number): EhrSpecialistNote[] {
  const pool = [
    { specialty: "Clinical pharmacy", headline: "Admission med reconciliation complete; interactions reviewed with team." },
    { specialty: "Nutrition", headline: "Calorie / protein targets set; diet advanced as tolerated per service." },
    { specialty: "Physiotherapy", headline: "Early mobilisation plan; gait aid and O₂ titration on ambulation." },
    { specialty: "Case management", headline: "Estimated LOS, disposition barriers, and insurer touchpoints documented." },
    { specialty: "Infection control", headline: "Isolation precautions per protocol; hand hygiene audit compliant." },
  ] as const;
  return [0, 1, 2].map((j) => {
    const row = pool[(h + j) % pool.length]!;
    return {
      specialty: row.specialty,
      dated: addDays(p.admissionDate, j),
      signed: true,
      headline: row.headline,
    };
  });
}

function buildExtraOrders(p: EhrPatient, h: number): EhrOrderLine[] {
  return [0, 1, 2, 3].map((j) => ({
    text: EXTRA_ORDER_LINES[(h + j) % EXTRA_ORDER_LINES.length]!,
    orderedAt: addDays(p.admissionDate, j < 2 ? 0 : 1),
    status: j === 0 ? "completed" : "active",
  }));
}

function buildExtraDocuments(p: EhrPatient, h: number): EhrDocument[] {
  if (p.documents.length >= 9) return [];
  const want = Math.min(4, 9 - p.documents.length);
  const kinds: EhrDocKind[] = ["LAB_PANEL", "CARDIOLOGY_NOTE", "DISCHARGE_SUMMARY", "SURGEON_NOTE"];
  const titles = [
    "Nursing intake — vitals baseline & risk scores",
    "Hospitalist day-1 progress stub",
    "Provisional discharge planning worksheet (draft)",
    "Allied health — initial screen",
  ];
  const out: EhrDocument[] = [];
  for (let i = 0; i < want; i++) {
    const kind = kinds[(h + i) % kinds.length]!;
    out.push({
      id: `${p.uhid}-depth-${h}-${i}`,
      kind,
      title: titles[(h + i) % titles.length]!,
      effectiveDate: addDays(p.admissionDate, i === 0 ? 0 : 1),
      summary:
        kind === "LAB_PANEL"
          ? "Chemistry / haematology surveillance row auto-generated for mock depth."
          : "Signed or cosigned in mock EHR — narrative aligns with admission diagnosis cluster.",
    });
  }
  return out;
}

function defaultFamily(h: number): string[] {
  return [FAMILY_SNIPPETS[h % FAMILY_SNIPPETS.length]!, FAMILY_SNIPPETS[(h + 3) % FAMILY_SNIPPETS.length]!];
}

function defaultSocial(p: EhrPatient, h: number): string {
  const work = p.age < 22 ? "Student" : p.age > 62 ? "Retired" : "Employed — desk / field work per chart";
  const tobacco = h % 3 === 0 ? "Never smoker" : h % 3 === 1 ? "Former smoker" : "Tobacco status documented — counselling offered";
  const etoh = h % 4 === 0 ? "Alcohol: occasional" : "Alcohol: denies heavy use";
  return `${work}; lives with family / self per registration; ${tobacco}; ${etoh}.`;
}

function defaultImmunizations(h: number): string[] {
  const pool = [
    "Influenza — current season documented",
    "Tdap / adult booster per national schedule",
    "COVID-19 primary series complete",
    "Hepatitis B — complete (childhood)",
    "Pneumococcal — age-based indication reviewed",
  ];
  return [pool[h % pool.length]!, pool[(h + 2) % pool.length]!, pool[(h + 4) % pool.length]!];
}

function defaultCareTeam(p: EhrPatient, h: number) {
  const residents = ["Dr. A. Krishnan", "Dr. M. Bose", "Dr. S. Ali", "Dr. R. Sen"];
  const nurses = ["RN Lead — Unit", "Charge RN — Night", "RN — Primary"];
  const cm = ["Case manager — IP", "Social worker — consult"];
  return [
    { role: "Attending physician", name: p.attendingPhysician, since: p.admissionDate },
    { role: "House officer / resident", name: residents[h % residents.length]!, since: p.admissionDate },
    { role: "Bedside nursing", name: nurses[h % nurses.length]!, since: p.admissionDate },
    { role: "Care coordination", name: cm[h % cm.length]!, since: addDays(p.admissionDate, 1) },
  ];
}

function enrichEncounterSummary(p: EhrPatient): string | undefined {
  const tail =
    " Code status, language preference, and ADT class reviewed on admission. Interdisciplinary notes (pharmacy, nutrition, PT/OT as applicable) appear in the chart stream.";
  if (p.encounterSummary) {
    if (p.encounterSummary.includes("Interdisciplinary notes")) return p.encounterSummary;
    return `${p.encounterSummary}${tail}`;
  }
  return `${p.name} — ${p.age}y ${p.sex}, admitted ${p.admissionDate} to ${p.ward} under ${p.attendingPhysician}.${tail}`;
}

function enrichProblemList(p: EhrPatient): EhrPatient["problemList"] {
  if (!p.problemList?.length) return p.problemList;
  return p.problemList.map((row, i) => ({
    ...row,
    recordedDate: row.recordedDate ?? p.admissionDate,
    clinicalStatus: row.clinicalStatus ?? (i === 0 ? "Active — principal" : "Active — secondary"),
  }));
}

export function augmentChartDepth(p: EhrPatient): EhrPatient {
  const h = hashUhid(p.uhid);
  const extraLabs = buildExtraLabs(p, h);
  const extraVitals = buildExtraVitals(p, h);
  const extraNotes = buildExtraNotes(p, h);
  const extraOrders = buildExtraOrders(p, h);
  const extraMeds = pickExtraMeds(p, h, 3);
  const extraDocs = buildExtraDocuments(p, h);

  const { heightCm, weightKg } = resolveAnthropometricsForPatient(p);
  const bloodGroup = p.bloodGroup ?? BLOOD_GROUPS[h % BLOOD_GROUPS.length]!;
  const codeStatus = p.codeStatus ?? (h % 11 === 0 ? "DNR/DNI — documented discussion" : "Full code — goals of care reviewed");
  const languagePreferred = p.languagePreferred ?? (h % 5 === 0 ? "Hindi / English" : "English");
  const patientClass = p.patientClass ?? "Inpatient — acute";
  const primaryCarePhysician =
    p.primaryCarePhysician ?? `Dr. ${["P. Mehta", "S. Khanna", "V. Iyer", "N. Kapoor"][(h >> 3) % 4]} — City General OPD`;

  return {
    ...p,
    problemList: enrichProblemList(p),
    documents: [...p.documents, ...extraDocs],
    labs: [...p.labs, ...extraLabs],
    specialistNotes: [...p.specialistNotes, ...extraNotes],
    vitals: [...(p.vitals ?? []), ...extraVitals],
    orders: [...(p.orders ?? []), ...extraOrders],
    medications: [...(p.medications ?? []), ...extraMeds],
    familyHistory: p.familyHistory ?? defaultFamily(h),
    socialHistory: p.socialHistory ?? defaultSocial(p, h),
    immunizations: p.immunizations ?? defaultImmunizations(h),
    careTeam: p.careTeam ?? defaultCareTeam(p, h),
    heightCm,
    weightKg,
    bloodGroup,
    codeStatus,
    languagePreferred,
    patientClass,
    primaryCarePhysician,
    encounterSummary: enrichEncounterSummary(p),
  };
}
