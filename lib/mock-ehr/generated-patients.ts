/**
 * Procedural mock charts from templates. Merged with hand-authored fixtures in `records.ts`
 * into one catalog sorted by patient name — no secondary tier or “generated-only” behaviour at runtime.
 */
import { inferIcd10ForDiagnosis } from "@/lib/mock-ehr/chart-problems";
import type { EhrDocument, EhrDocKind, EhrLabResult, EhrPatient, EhrSpecialistNote } from "@/lib/mock-ehr/types";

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
  docKinds: EhrDocKind[];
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
    docKinds: ["LAB_PANEL", "USG", "ID_PROOF"],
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
    docKinds: ["LAB_PANEL", "SURGEON_NOTE", "ID_PROOF", "INSURANCE_CARD"],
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
    docKinds: ["CT", "LAB_PANEL", "SURGEON_NOTE", "INSURANCE_CARD"],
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
    docKinds: ["LAB_PANEL", "USG", "ID_PROOF", "INSURANCE_CARD"],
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
    docKinds: ["CT", "LAB_PANEL", "ID_PROOF", "INSURANCE_CARD"],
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
    docKinds: ["ECHO", "LAB_PANEL", "ID_PROOF", "INSURANCE_CARD"],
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
    docKinds: ["LAB_PANEL", "USG", "ID_PROOF", "INSURANCE_CARD"],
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
    docKinds: ["USG", "LAB_PANEL", "SURGEON_NOTE", "INSURANCE_CARD"],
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
    docKinds: ["USG", "LAB_PANEL", "SURGEON_NOTE", "INSURANCE_CARD"],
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
    docKinds: ["USG", "LAB_PANEL", "SURGEON_NOTE", "INSURANCE_CARD"],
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
    docKinds: ["LAB_PANEL", "USG", "ID_PROOF", "INSURANCE_CARD"],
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
  {
    name: "Sreedevi Nair",
    age: 59,
    sex: "Female",
    ward: "Neurology — monitored bed",
    dx: ["Acute ischaemic stroke — left MCA", "Hypertension"],
    insurer: "Star Health",
    policy: "STAR-NR-77155",
    physician: "Dr. P. Menon",
    conservative: 0,
    docKinds: ["CT", "MRI", "LAB_PANEL", "ID_PROOF", "INSURANCE_CARD", "CARDIOLOGY_NOTE"],
    labSummary: "CT ASPECTS 8; MRI DWI positive; platelets 210k.",
  },
  {
    name: "Basheer Ahmed",
    age: 44,
    sex: "Male",
    ward: "Medical ICU",
    dx: ["Severe sepsis — urinary source", "Acute kidney injury"],
    insurer: "HDFC Ergo",
    policy: "HDFC-SEP-33002",
    physician: "Dr. R. Haque",
    conservative: 0,
    docKinds: ["LAB_PANEL", "USG", "ID_PROOF", "INSURANCE_CARD", "SURGEON_NOTE"],
    labSummary: "WBC 22; creatinine 2.0; urine culture growing E. coli.",
  },
  {
    name: "Chitra Ramaswamy",
    age: 38,
    sex: "Female",
    ward: "Oncology day-care",
    dx: ["Febrile neutropenia post-chemotherapy"],
    insurer: "Star Health",
    policy: "STAR-ONC-44090",
    physician: "Dr. L. Swaminathan",
    conservative: 0,
    docKinds: ["LAB_PANEL", "ID_PROOF", "INSURANCE_CARD", "CT"],
    labSummary: "ANC 0.2; procalcitonin 0.4; CXR clear.",
  },
  {
    name: "Omkar Patwardhan",
    age: 51,
    sex: "Male",
    ward: "Pulmonology",
    dx: ["COPD exacerbation — type II respiratory failure"],
    insurer: "HDFC Ergo",
    policy: "HDFC-PUL-88221",
    physician: "Dr. V. Kulkarni",
    conservative: 0,
    docKinds: ["LAB_PANEL", "ECHO", "ID_PROOF", "INSURANCE_CARD", "CT"],
    labSummary: "pH 7.32, pCO₂ 52; cor pulmonale on echo.",
  },
  {
    name: "Jessy Joseph",
    age: 33,
    sex: "Female",
    ward: "Obstetrics HDU",
    dx: ["Postpartum haemorrhage — atonic uterus"],
    insurer: "Star Health",
    policy: "STAR-MAT-22001",
    physician: "Dr. A. George",
    conservative: 0,
    docKinds: ["USG", "LAB_PANEL", "ID_PROOF", "INSURANCE_CARD", "SURGEON_NOTE"],
    labSummary: "Hb drop 10.2 → 6.8; uterotonic response documented.",
  },
  {
    name: "Tarun Malhotra",
    age: 27,
    sex: "Male",
    ward: "Infectious diseases",
    dx: ["Dengue fever — warning phase"],
    insurer: "HDFC Ergo",
    policy: "HDFC-ID-11902",
    physician: "Dr. N. Kapoor",
    conservative: 0,
    docKinds: ["LAB_PANEL", "ID_PROOF", "INSURANCE_CARD", "CT"],
    labSummary: "Platelets 85k; haematocrit rise 8%; NS bolus.",
  },
  {
    name: "Malathi Suresh",
    age: 62,
    sex: "Female",
    ward: "Nephrology",
    dx: ["Acute peritoneal dialysis complication — suspected peritonitis"],
    insurer: "Star Health",
    policy: "STAR-REN-77122",
    physician: "Dr. S. Suresh",
    conservative: 0,
    docKinds: ["LAB_PANEL", "ID_PROOF", "INSURANCE_CARD", "MRI"],
    labSummary: "Cloudy effluent; WBC in fluid 450; Gram stain pending.",
  },
  {
    name: "Harshvardhan Singh",
    age: 46,
    sex: "Male",
    ward: "ENT",
    dx: ["Peritonsillar abscess — incision and drainage planned"],
    insurer: "HDFC Ergo",
    policy: "HDFC-ENT-55110",
    physician: "Dr. K. Bhalla",
    conservative: 0,
    docKinds: ["CT", "LAB_PANEL", "ID_PROOF", "INSURANCE_CARD", "SURGEON_NOTE", "ANESTHESIA_FITNESS"],
    labSummary: "WBC 16; airway patency maintained; US-guided drainage discussed.",
  },
  {
    name: "Padma Venkat",
    age: 73,
    sex: "Female",
    ward: "Geriatric medicine",
    dx: ["Delirium superimposed on dementia", "Urinary tract infection"],
    insurer: "Star Health",
    policy: "STAR-GER-99001",
    physician: "Dr. M. Venkat",
    conservative: 0,
    docKinds: ["LAB_PANEL", "MRI", "ID_PROOF", "INSURANCE_CARD"],
    labSummary: "CAM-positive; Na 132; urine nitrite positive.",
  },
  {
    name: "Rizwan Syed",
    age: 35,
    sex: "Male",
    ward: "Surgical oncology",
    dx: ["Post-operative ileus after colectomy"],
    insurer: "HDFC Ergo",
    policy: "HDFC-SUR-66190",
    physician: "Dr. I. Syed",
    conservative: 0,
    docKinds: ["LAB_PANEL", "USG", "ID_PROOF", "INSURANCE_CARD", "DISCHARGE_SUMMARY"],
    labSummary: "K+ 3.2; nasogastric on free drainage; awaiting return of bowel sounds.",
  },
  {
    name: "Elena D'Souza",
    age: 55,
    sex: "Female",
    ward: "Gastroenterology day-care",
    dx: ["Bleeding peptic ulcer — Forrest IIb", "Anaemia"],
    insurer: "Star Health",
    policy: "STAR-GI-55102",
    physician: "Dr. J. D'Souza",
    conservative: 0,
    docKinds: ["LAB_PANEL", "USG", "SURGEON_NOTE", "ID_PROOF", "INSURANCE_CARD"],
    labSummary: "Hb 7.8; urea 48; endoscopy report on file with clip placement.",
  },
  {
    name: "Manoj Pillai",
    age: 61,
    sex: "Male",
    ward: "Cardiology ICU step-down",
    dx: ["NSTEMI — on dual antiplatelet therapy"],
    insurer: "HDFC Ergo",
    policy: "HDFC-CV-77100",
    physician: "Dr. T. Nair",
    conservative: 0,
    docKinds: ["LAB_PANEL", "ECHO", "CARDIOLOGY_NOTE", "ID_PROOF", "INSURANCE_CARD", "ANGIOGRAPHY"],
    labSummary: "Troponin trend positive; echo regional wall motion abnormality.",
  },
  {
    name: "Sneha Krishnamurthy",
    age: 28,
    sex: "Female",
    ward: "OBG HDU",
    dx: ["Severe pre-eclampsia"],
    insurer: "Star Health",
    policy: "STAR-MAT-33088",
    physician: "Dr. R. Krishnan",
    conservative: 0,
    docKinds: ["LAB_PANEL", "USG", "ID_PROOF", "INSURANCE_CARD", "SURGEON_NOTE"],
    labSummary: "BP 160/105; proteinuria 2+; LFTs monitored; MgSO₄ protocol.",
  },
  {
    name: "Daniel Okeke",
    age: 42,
    sex: "Male",
    ward: "Neurosurgery",
    dx: ["Traumatic subdural haematoma — post-evacuation"],
    insurer: "HDFC Ergo",
    policy: "HDFC-NS-44001",
    physician: "Dr. A. Okeke",
    conservative: 0,
    docKinds: ["CT", "MRI", "LAB_PANEL", "ID_PROOF", "INSURANCE_CARD", "SURGEON_NOTE"],
    labSummary: "Post-op CT shows evacuated collection; Na 138.",
  },
  {
    name: "Geetha Ravi",
    age: 50,
    sex: "Female",
    ward: "Endocrine",
    dx: ["Thyrotoxicosis with thyroid storm — ruled in"],
    insurer: "Star Health",
    policy: "STAR-END-22011",
    physician: "Dr. S. Ravi",
    conservative: 0,
    docKinds: ["LAB_PANEL", "USG", "ID_PROOF", "INSURANCE_CARD", "MRI"],
    labSummary: "Free T4 elevated; TSH suppressed; ICU step-down documented.",
  },
  {
    name: "Vivek Chauhan",
    age: 37,
    sex: "Male",
    ward: "Orthopaedics",
    dx: ["Open tibia fracture — external fixator in situ"],
    insurer: "HDFC Ergo",
    policy: "HDFC-ORT-99021",
    physician: "Dr. H. Chauhan",
    conservative: 0,
    docKinds: ["CT", "LAB_PANEL", "SURGEON_NOTE", "ID_PROOF", "INSURANCE_CARD", "ANESTHESIA_FITNESS"],
    labSummary: "Hb 11.1; cultures sent; ortho rounds document soft-tissue status.",
  },
  {
    name: "Anjali Bose",
    age: 6,
    sex: "Female",
    ward: "Paediatric ward",
    dx: ["Acute glomerulonephritis — post-streptococcal"],
    insurer: "Star Health",
    policy: "STAR-PED-11002",
    physician: "Dr. P. Bose",
    conservative: 0,
    docKinds: ["LAB_PANEL", "USG", "ID_PROOF", "INSURANCE_CARD"],
    labSummary: "ASO titre elevated; complement low; urine RBC casts.",
  },
  {
    name: "Suresh Iyer",
    age: 58,
    sex: "Male",
    ward: "Haematology",
    dx: ["Immune thrombocytopenic purpura — refractory"],
    insurer: "HDFC Ergo",
    policy: "HDFC-HEM-55190",
    physician: "Dr. L. Iyer",
    conservative: 0,
    docKinds: ["LAB_PANEL", "ID_PROOF", "INSURANCE_CARD", "SURGEON_NOTE"],
    labSummary: "Platelets 12k; IVIG course 2/2; bleeding precautions documented.",
  },
  {
    name: "Nandini Deshpande",
    age: 44,
    sex: "Female",
    ward: "Breast surgery",
    dx: ["Invasive ductal carcinoma — neoadjuvant chemotherapy cycle 2"],
    insurer: "Star Health",
    policy: "STAR-ONC-77101",
    physician: "Dr. K. Deshpande",
    conservative: 0,
    docKinds: ["LAB_PANEL", "MRI", "ID_PROOF", "INSURANCE_CARD", "CARDIOLOGY_NOTE"],
    labSummary: "ANC 1.8; echo EF preserved prior to anthracycline.",
  },
  {
    name: "Joseph Mathew",
    age: 69,
    sex: "Male",
    ward: "Vascular surgery",
    dx: ["Critical limb ischaemia — Fontaine stage IV"],
    insurer: "HDFC Ergo",
    policy: "HDFC-VAS-66100",
    physician: "Dr. G. Mathew",
    conservative: 6,
    docKinds: ["CT", "LAB_PANEL", "ANGIOGRAPHY", "ID_PROOF", "INSURANCE_CARD", "SURGEON_NOTE"],
    labSummary: "ABI 0.3; tissue loss digit 2; angio run-off poor.",
  },
  {
    name: "Ritu Saxena",
    age: 31,
    sex: "Female",
    ward: "Dermatology",
    dx: ["Stevens-Johnson syndrome — drug-induced"],
    insurer: "Star Health",
    policy: "STAR-DERM-22090",
    physician: "Dr. N. Saxena",
    conservative: 0,
    docKinds: ["LAB_PANEL", "ID_PROOF", "INSURANCE_CARD", "SURGEON_NOTE"],
    labSummary: "BSA involvement ~18%; FBC and LFTs trending.",
  },
  {
    name: "Madhav Rao",
    age: 47,
    sex: "Male",
    ward: "Gastroenterology",
    dx: ["Acute pancreatitis — necrotising risk features"],
    insurer: "HDFC Ergo",
    policy: "HDFC-GI-88210",
    physician: "Dr. P. Rao",
    conservative: 1,
    docKinds: ["CT", "LAB_PANEL", "ID_PROOF", "INSURANCE_CARD", "SURGEON_NOTE"],
    labSummary: "Lipase markedly elevated; CRP high; CT severity index documented.",
  },
  {
    name: "Sana Farooq",
    age: 32,
    sex: "Female",
    ward: "Cardiology HDU",
    dx: ["Pulmonary embolism — intermediate risk"],
    insurer: "Star Health",
    policy: "STAR-CV-99222",
    physician: "Dr. A. Farooq",
    conservative: 0,
    docKinds: ["CT", "ECHO", "LAB_PANEL", "ID_PROOF", "INSURANCE_CARD", "CARDIOLOGY_NOTE"],
    labSummary: "CTPA segmental emboli; troponin borderline; RV strain trend monitored.",
  },
  {
    name: "Prakash Shetty",
    age: 74,
    sex: "Male",
    ward: "Geriatric medicine",
    dx: ["Severe community-acquired pneumonia with delirium"],
    insurer: "HDFC Ergo",
    policy: "HDFC-GER-77019",
    physician: "Dr. M. Shetty",
    conservative: 0,
    docKinds: ["CT", "LAB_PANEL", "ID_PROOF", "INSURANCE_CARD", "DISCHARGE_SUMMARY"],
    labSummary: "CRP rising trend; CURB-65 high; oxygen escalation documented.",
  },
  {
    name: "Bhavna Kapoor",
    age: 40,
    sex: "Female",
    ward: "General surgery",
    dx: ["Acute cholecystitis with recurrent biliary colic"],
    insurer: "Star Health",
    policy: "STAR-SUR-33018",
    physician: "Dr. V. Kapoor",
    conservative: 5,
    docKinds: ["USG", "LAB_PANEL", "SURGEON_NOTE", "ID_PROOF", "INSURANCE_CARD", "ANESTHESIA_FITNESS"],
    labSummary: "USG wall thickening + stones; LFT mild cholestatic pattern.",
  },
  {
    name: "Naveen Thomas",
    age: 57,
    sex: "Male",
    ward: "Cardiothoracic surgery",
    dx: ["Triple vessel coronary artery disease — planned CABG"],
    insurer: "HDFC Ergo",
    policy: "HDFC-CTS-41102",
    physician: "Dr. K. Thomas",
    conservative: 8,
    docKinds: ["ANGIOGRAPHY", "ECHO", "LAB_PANEL", "CARDIOLOGY_NOTE", "ID_PROOF", "INSURANCE_CARD", "ANESTHESIA_FITNESS"],
    labSummary: "Angio severe proximal LAD/LCX lesions; EF 42%; surgeon consent discussed.",
  },
  {
    name: "Rashmi Kulshreshtha",
    age: 35,
    sex: "Female",
    ward: "Endocrinology",
    dx: ["Type 2 diabetes with diabetic ketoacidosis"],
    insurer: "Star Health",
    policy: "STAR-END-11071",
    physician: "Dr. T. Kulshreshtha",
    conservative: 0,
    docKinds: ["LAB_PANEL", "ID_PROOF", "INSURANCE_CARD", "DISCHARGE_SUMMARY"],
    labSummary: "Anion gap elevated; ketones high; insulin infusion and closure trend charted.",
  },
];

function isoDate(offsetDays: number): string {
  const d = new Date("2026-04-10T12:00:00Z");
  d.setUTCDate(d.getUTCDate() - offsetDays);
  return d.toISOString().slice(0, 10);
}

function docTitle(kind: EhrDocKind): string {
  switch (kind) {
    case "USG":
      return "Ultrasound report";
    case "CT":
      return "CT report";
    case "MRI":
      return "MRI report";
    case "LAB_PANEL":
      return "Laboratory panel";
    case "SURGEON_NOTE":
      return "Surgical / consultant note";
    case "CARDIOLOGY_NOTE":
      return "Cardiology note";
    case "ECHO":
      return "Echocardiogram";
    case "ID_PROOF":
      return "Photo ID";
    case "INSURANCE_CARD":
      return "Insurance card scan";
    case "ANGIOGRAPHY":
      return "Angiography report";
    case "ANESTHESIA_FITNESS":
      return "Anaesthesia fitness";
    case "DISCHARGE_SUMMARY":
      return "Discharge / summary document";
    default:
      return "Clinical document";
  }
}

function clipDx(s: string, max: number): string {
  const t = s.trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max)}…`;
}

function docSummary(kind: EhrDocKind, primaryDx: string): string {
  const dx = clipDx(primaryDx, 96);
  if (kind === "LAB_PANEL") return "See structured impression in labs section.";
  if (kind === "ID_PROOF") return "Government-issued ID indexed to registration.";
  if (kind === "INSURANCE_CARD") return "Insurer e-card / policy identifier on file.";
  if (kind === "USG") return `Sonographic narrative tied to working problem: ${dx}.`;
  if (kind === "CT") return `CT impression indexed for ${dx}; series available in PACS.`;
  if (kind === "MRI") return `MRI read aligned to admission thread (${dx}).`;
  if (kind === "ECHO") return `Transthoracic echo summary contextual to ${dx}.`;
  if (kind === "SURGEON_NOTE") return `Consultant plan and indication narrative referencing ${dx}.`;
  if (kind === "CARDIOLOGY_NOTE") return `Cardiology assessment and risk discussion for ${dx}.`;
  if (kind === "ANGIOGRAPHY") return `Invasive angiography report supporting anatomy / revascularisation discussion (${dx}).`;
  if (kind === "ANESTHESIA_FITNESS") return `Anaesthesia fitness and ASA stratification for the episode treating ${dx}.`;
  if (kind === "DISCHARGE_SUMMARY") return `Prior-episode summary bridging to current admission focus: ${dx}.`;
  return "Indexed from mock EHR media store with narrative stub.";
}

function buildDocs(
  prefix: string,
  kinds: Template["docKinds"],
  dayOffsets: number[],
  primaryDx: string,
): EhrDocument[] {
  return kinds.map((kind, i) => ({
    id: `${prefix}-d${i}`,
    kind,
    title: docTitle(kind),
    effectiveDate: isoDate(dayOffsets[i] ?? 2 + i),
    summary: docSummary(kind, primaryDx),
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
  if (t.includes("pulmonary emboli") || t.includes("pulmonary embolism")) return "Therapeutic anticoagulation";
  if (t.includes("sepsis")) return "ICU sepsis bundle + source control planning";
  if (t.includes("copd")) return "Non-invasive ventilation and bronchodilator protocol";
  if (t.includes("peritonsillar") || t.includes("abscess")) return "Incision and drainage under anaesthesia";
  if (t.includes("knee") || t.includes("tka")) return "Total knee arthroplasty";
  return "Inpatient management as per treating team";
}

function buildEncounterSummary(t: Template, proc: string): string {
  const primary = t.dx[0];
  return `${t.age}y ${t.sex.toLowerCase()} on ${t.ward}: ${primary}. Attending ${t.physician}. Planned pathway includes ${proc}. Mock chart includes ${t.docKinds.length} indexed documents and serial labs.`;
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
      t.dx[0],
    );
    const proc = inferProcedure(t.dx);
    const labs: EhrLabResult[] = [
      {
        panel: "Inpatient chemistry / haematology panel",
        collectedAt: isoDate(labOff),
        impression: t.labSummary,
      },
      {
        panel: "Repeat / add-on panel",
        collectedAt: isoDate(labOff - 1),
        impression: "Coagulation profile and renal panel repeated per protocol; suitable for insurer desk snapshot.",
      },
      {
        panel: "Trend panel (dynamic risk follow-up)",
        collectedAt: isoDate(Math.max(0, labOff - 2)),
        impression: `${t.dx[0]} trend recheck to correlate admission severity with treatment response.`,
      },
    ];
    const specialistNotes: EhrSpecialistNote[] = [
      {
        specialty: "Treating service",
        dated: isoDate(admitOff - 1),
        signed: true,
        headline: `${t.dx[0]} — plan documented; ${proc} discussed.`,
      },
      {
        specialty: "Hospital medicine",
        dated: isoDate(admitOff),
        signed: true,
        headline: `Admission orderset completed; VTE prophylaxis; diet and monitoring per pathway.`,
      },
      {
        specialty: "Utilisation / care coordination",
        dated: isoDate(Math.max(0, admitOff - 2)),
        signed: n % 6 !== 0,
        headline: `Insurer-facing summary ties ${t.dx[0]} to ${proc}; document index and recency validated for desk review.`,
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
      allergies: n % 7 === 0 ? ["Penicillin — unknown reaction"] : ["NKDA"],
      pastMedicalHistory:
        t.age >= 60 ? ["Hypertension", "Dyslipidaemia"] : t.age >= 45 ? ["Hypertension"] : undefined,
      encounterSummary: buildEncounterSummary(t, proc),
      vitals: [
        { at: `${isoDate(admitOff)}T08:00:00`, bp: `${120 + (n % 15)}/${78 + (n % 8)}`, hr: 72 + (n % 12), spo2: 97, tempC: 36.6, rr: 16 },
        { at: `${isoDate(admitOff)}T20:00:00`, bp: `${128 + (n % 10)}/${80 + (n % 6)}`, hr: 68 + (n % 10), spo2: 98, tempC: 36.7, rr: 15 },
      ],
      medications: [
        { name: "IV crystalloids", route: "IV", dose: "maintenance", started: isoDate(admitOff), status: "active" },
        { name: "Paracetamol", route: "PO", dose: "650 mg PRN", started: isoDate(admitOff), status: "active" },
        { name: "Diagnosis-directed therapy", route: "PO/IV", dose: `${proc} pathway bundle`, started: isoDate(admitOff), status: "active" },
      ],
      orders: [
        { text: "Admission order set + nursing admission bundle", orderedAt: isoDate(admitOff), status: "completed" },
        { text: "Insurer cashless intimation when bed confirmed", orderedAt: isoDate(admitOff), status: "active" },
        { text: `Documentation reconciliation for ${t.dx[0]} and planned ${proc}`, orderedAt: isoDate(admitOff), status: "completed" },
      ],
    };
  });
}
