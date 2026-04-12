import { inferIcd10ForDiagnosis } from "@/lib/mock-ehr/chart-problems";
import type { EhrDocument, EhrLabResult, EhrPatient, EhrSpecialistNote } from "@/lib/mock-ehr/types";

type Template = {
  name: string;
  age: number;
  sex: string;
  ward: string;
  dx: string[];
  insurer: "Star Health" | "HDFC Ergo";
  policy: string;
  physician: string;
  conservative: number;
  docKinds: ("USG" | "LAB_PANEL" | "SURGEON_NOTE" | "CT" | "ECHO" | "ID_PROOF" | "INSURANCE_CARD")[];
  labSummary: string;
};

const TEMPLATES: Template[] = [
  {
    name: "Ananya Krishnan",
    age: 34,
    sex: "Female",
    ward: "Respiratory — Ward A",
    dx: ["Community-acquired pneumonia — moderate"],
    insurer: "Star Health",
    policy: "STAR-RES-44001",
    physician: "Dr. S. Reddy",
    conservative: 0,
    docKinds: ["LAB_PANEL", "USG", "ID_PROOF", "INSURANCE_CARD"],
    labSummary: "WBC 14.1, procalcitonin 0.8; CXR opacity RLL.",
  },
  {
    name: "Vikram Solanki",
    age: 52,
    sex: "Male",
    ward: "Medicine — Ward D",
    dx: ["Cellulitis left lower limb"],
    insurer: "HDFC Ergo",
    policy: "HDFC-MED-99201",
    physician: "Dr. L. Joseph",
    conservative: 0,
    docKinds: ["LAB_PANEL", "SURGEON_NOTE", "ID_PROOF"],
    labSummary: "CRP 120, WBC 11.8; skin marking photos in chart.",
  },
  {
    name: "Deepa Menon",
    age: 48,
    sex: "Female",
    ward: "Endocrine day-care",
    dx: ["Uncontrolled T2DM with ketosis"],
    insurer: "Star Health",
    policy: "STAR-DM-77120",
    physician: "Dr. N. Pillai",
    conservative: 2,
    docKinds: ["LAB_PANEL", "ECHO", "ID_PROOF", "INSURANCE_CARD"],
    labSummary: "Glucose 340, ketones moderate; HbA1c 9.2%.",
  },
  {
    name: "Rahul Bhattacharya",
    age: 39,
    sex: "Male",
    ward: "Ortho — Ward E",
    dx: ["Closed fracture radius — post-reduction"],
    insurer: "HDFC Ergo",
    policy: "HDFC-ORT-55302",
    physician: "Dr. K. Sen",
    conservative: 0,
    docKinds: ["CT", "LAB_PANEL", "SURGEON_NOTE"],
    labSummary: "Hb 13.2; X-ray series documented alignment.",
  },
  {
    name: "Sunita Patil",
    age: 58,
    sex: "Female",
    ward: "Nephrology",
    dx: ["Acute kidney injury — prerenal"],
    insurer: "Star Health",
    policy: "STAR-REN-66109",
    physician: "Dr. A. Khan",
    conservative: 0,
    docKinds: ["LAB_PANEL", "USG", "ID_PROOF"],
    labSummary: "Creatinine 2.4 from 1.0; urine microscopy bland.",
  },
  {
    name: "Arjun Varma",
    age: 29,
    sex: "Male",
    ward: "ER observation",
    dx: ["Renal colic — ureteric calculus"],
    insurer: "HDFC Ergo",
    policy: "HDFC-ER-22088",
    physician: "Dr. M. Bose",
    conservative: 0,
    docKinds: ["CT", "LAB_PANEL", "ID_PROOF"],
    labSummary: "CT KUB 4 mm distal stone; mild hydronephrosis.",
  },
  {
    name: "Meera Ilango",
    age: 66,
    sex: "Female",
    ward: "Stroke unit",
    dx: ["Acute ischaemic stroke — MCA territory"],
    insurer: "Star Health",
    policy: "STAR-NR-88012",
    physician: "Dr. R. Thomas",
    conservative: 0,
    docKinds: ["CT", "LAB_PANEL", "ID_PROOF", "INSURANCE_CARD"],
    labSummary: "MRI DWI positive; INR 1.0; platelets adequate.",
  },
  {
    name: "Sanjay Kulkarni",
    age: 45,
    sex: "Male",
    ward: "GI surgery",
    dx: ["Inguinal hernia — elective repair planned"],
    insurer: "HDFC Ergo",
    policy: "HDFC-SUR-44190",
    physician: "Dr. P. Desai",
    conservative: 4,
    docKinds: ["USG", "LAB_PANEL", "SURGEON_NOTE", "INSURANCE_CARD"],
    labSummary: "Routine pre-op within range; surgeon note signed.",
  },
  {
    name: "Lakshmi Narayanan",
    age: 71,
    sex: "Female",
    ward: "Cardiology",
    dx: ["Heart failure with reduced EF exacerbation"],
    insurer: "Star Health",
    policy: "STAR-CHF-33001",
    physician: "Dr. V. Anand",
    conservative: 0,
    docKinds: ["ECHO", "LAB_PANEL", "ID_PROOF"],
    labSummary: "BNP 980; echo EF 30%; diuresis started.",
  },
  {
    name: "Imran Qureshi",
    age: 36,
    sex: "Male",
    ward: "Pulmonology",
    dx: ["Bronchial asthma — severe exacerbation"],
    insurer: "HDFC Ergo",
    policy: "HDFC-AST-11900",
    physician: "Dr. F. Ali",
    conservative: 0,
    docKinds: ["LAB_PANEL", "USG", "ID_PROOF"],
    labSummary: "ABG mild hypoxia; nebulisation response documented.",
  },
  {
    name: "Kavitha Sundaram",
    age: 41,
    sex: "Female",
    ward: "OBG",
    dx: ["Ectopic pregnancy — surgical management"],
    insurer: "Star Health",
    policy: "STAR-OBG-22044",
    physician: "Dr. H. Nair",
    conservative: 0,
    docKinds: ["USG", "LAB_PANEL", "SURGEON_NOTE"],
    labSummary: "β-hCG 4800; TVS adnexal mass; Hb stable.",
  },
  {
    name: "Nikhil Agarwal",
    age: 19,
    sex: "Male",
    ward: "Surgical ER",
    dx: ["Testicular torsion — suspected"],
    insurer: "HDFC Ergo",
    policy: "HDFC-PED-77812",
    physician: "Dr. G. Rao",
    conservative: 0,
    docKinds: ["USG", "LAB_PANEL", "SURGEON_NOTE"],
    labSummary: "Doppler reduced flow; urgent surgical consult.",
  },
  {
    name: "Priya Raman",
    age: 54,
    sex: "Female",
    ward: "Rheumatology",
    dx: ["Rheumatoid arthritis flare"],
    insurer: "Star Health",
    policy: "STAR-RHE-55100",
    physician: "Dr. C. Mathew",
    conservative: 12,
    docKinds: ["LAB_PANEL", "ID_PROOF", "INSURANCE_CARD"],
    labSummary: "ESR 68, CCP positive; steroid bridge started.",
  },
  {
    name: "Harish Menon",
    age: 63,
    sex: "Male",
    ward: "Urology",
    dx: ["BPH with acute urinary retention"],
    insurer: "HDFC Ergo",
    policy: "HDFC-URO-66001",
    physician: "Dr. B. Iyer",
    conservative: 0,
    docKinds: ["USG", "LAB_PANEL", "SURGEON_NOTE"],
    labSummary: "PVR 450 ml; renal function monitored.",
  },
  {
    name: "Fatima Sheikh",
    age: 27,
    sex: "Female",
    ward: "Infectious diseases",
    dx: ["Typhoid fever — confirmed"],
    insurer: "Star Health",
    policy: "STAR-INF-99001",
    physician: "Dr. Z. Khan",
    conservative: 0,
    docKinds: ["LAB_PANEL", "USG", "ID_PROOF"],
    labSummary: "Blood culture Salmonella; WBC 9.2.",
  },
  {
    name: "Gaurav Sinha",
    age: 49,
    sex: "Male",
    ward: "Hepatology",
    dx: ["Alcoholic hepatitis — moderate"],
    insurer: "HDFC Ergo",
    policy: "HDFC-LIV-44112",
    physician: "Dr. S. Ghosh",
    conservative: 0,
    docKinds: ["LAB_PANEL", "USG", "ID_PROOF", "INSURANCE_CARD"],
    labSummary: "Bilirubin 4.2, INR 1.4; Maddrey calculated.",
  },
];

function isoDate(offsetDays: number): string {
  const d = new Date("2026-04-10T12:00:00Z");
  d.setUTCDate(d.getUTCDate() - offsetDays);
  return d.toISOString().slice(0, 10);
}

function buildDocs(prefix: string, kinds: Template["docKinds"], dayOffsets: number[]): EhrDocument[] {
  return kinds.map((kind, i) => ({
    id: `${prefix}-d${i}`,
    kind,
    title:
      kind === "USG"
        ? "Ultrasound report"
        : kind === "CT"
          ? "CT report"
          : kind === "LAB_PANEL"
            ? "Laboratory panel"
            : kind === "SURGEON_NOTE"
              ? "Surgical / consultant note"
              : kind === "ECHO"
                ? "Echocardiogram"
                : kind === "ID_PROOF"
                  ? "Photo ID"
                  : "Insurance card scan",
    effectiveDate: isoDate(dayOffsets[i] ?? 2 + i),
    summary:
      kind === "LAB_PANEL"
        ? "See structured impression in labs section."
        : "Indexed from mock EHR media store.",
  }));
}

function inferProcedure(dx: string[]): string {
  const t = dx.join(" ").toLowerCase();
  if (t.includes("append")) return "Appendectomy";
  if (t.includes("cad") || t.includes("coronary") || t.includes("cabg")) return "CABG";
  if (t.includes("chole") || t.includes("gall")) return "Laparoscopic cholecystectomy";
  if (t.includes("hernia")) return "Inguinal hernia repair";
  if (t.includes("ectopic")) return "Laparoscopic surgery";
  if (t.includes("torsion")) return "Emergency scrotal exploration";
  if (t.includes("stroke")) return "Inpatient neuro care";
  if (t.includes("pneumonia")) return "Inpatient medical management";
  if (t.includes("retention") || t.includes("bph")) return "Catheterisation + urology procedure";
  return "Inpatient management as per treating team";
}

export function makeGeneratedEhrPatients(): EhrPatient[] {
  return TEMPLATES.map((t, idx) => {
    const n = idx + 1;
    const uhid = `UHID-AUT-${String(n).padStart(3, "0")}`;
    const mrn = `CGH-GEN-${88000 + n}`;
    const admitOff = 2 + (n % 5);
    const labOff = admitOff - 1;
    const docs = buildDocs(
      uhid,
      t.docKinds,
      t.docKinds.map((_, i) => admitOff + i),
    );
    const labs: EhrLabResult[] = [
      {
        panel: "Core inpatient panel",
        collectedAt: isoDate(labOff),
        impression: t.labSummary,
      },
    ];
    const specialistNotes: EhrSpecialistNote[] = [
      {
        specialty: "Treating service",
        dated: isoDate(admitOff - 1),
        signed: true,
        headline: `${t.dx[0]} — plan documented; ${inferProcedure(t.dx)} discussed.`,
      },
    ];
    return {
      mrn,
      uhid,
      name: t.name,
      age: t.age,
      sex: t.sex,
      ward: t.ward,
      admissionDate: isoDate(admitOff),
      diagnoses: t.dx,
      problemList: t.dx.map((description) => ({
        icd10: inferIcd10ForDiagnosis(description),
        description,
      })),
      insurerOnFile: t.insurer,
      policyNumberOnFile: t.policy,
      attendingPhysician: t.physician,
      conservativeWeeksDocumented: t.conservative,
      documents: docs,
      labs,
      specialistNotes,
    };
  });
}
