/**
 * Rich mock clinical artifacts for the EHR simulator UI only.
 * NeMo continues to use {@link EhrPatient} documents/labs; this layer adds presentation detail.
 */
import {
  formatProblemDxLine,
  getProblemList,
  problemListClinicalString,
} from "@/lib/mock-ehr/chart-problems";
import type { EhrDocument, EhrLabResult, EhrPatient, EhrSpecialistNote } from "@/lib/mock-ehr/types";

export type LabAnalyteRow = {
  /** Display-only mock LOINC-style code */
  code: string;
  name: string;
  result: string;
  unit: string;
  refInterval: string;
  flag: "" | "H" | "L" | "*";
};

export type MockLabReport = {
  id: string;
  accession: string;
  /** Internal requisition / order control id */
  orderNumber: string;
  panelTitle: string;
  specimen: string;
  collectedAt: string;
  receivedInLabAt: string;
  resultedAt: string;
  priority: "Routine" | "STAT";
  orderingProvider: string;
  orderingDepartment: string;
  collectedLocation: string;
  /** Diagnoses / indications on the requisition */
  clinicalInfo: string;
  verifiedBy: string;
  pathologistOfRecord: string;
  performingLaboratory: string;
  instrumentLine: string;
  methodSummary: string;
  rows: LabAnalyteRow[];
  interpretiveComment: string;
  regulatoryFootnote: string;
};

export type MockImagingReport = {
  id: string;
  modality: string;
  studyTitle: string;
  /** Billing / order code label (illustrative only) */
  cptLabel: string;
  accession: string;
  performedAt: string;
  reportedAt: string;
  referringPhysician: string;
  clinicalHistory: string;
  comparison: string;
  technique: string;
  findings: string;
  impression: string;
  dictatedBy: string;
  electronicallySigned: string;
  addendumLine: string;
};

export type MockClinicFile = {
  id: string;
  folder: "Clinical" | "Radiology" | "Registration" | "Administrative";
  displayName: string;
  docType: string;
  authoredAt: string;
  encounterType: string;
  cosignerLine: string;
  attestationLine: string;
  sections: { heading: string; body: string }[];
};

export type MockPrescription = {
  id: string;
  rxNumber: string;
  writtenAt: string;
  medication: string;
  genericName: string;
  strength: string;
  doseForm: string;
  route: string;
  sigPatient: string;
  /** Dispense quantity as written on Rx */
  quantityDispensed: string;
  daysSupply: number;
  /** Structured dispense unit for pharmacy */
  dispenseUnit: string;
  /** Mock NDC (illustrative) */
  ndc: string;
  refillsAuthorized: number;
  indication: string;
  prescriber: string;
  deaDisplay: string;
  status: string;
  pharmacyName: string;
  pharmacyPhone: string;
  pharmacyAddress: string;
};

export type ClinicalArtifactsView = {
  labReports: MockLabReport[];
  imagingReports: MockImagingReport[];
  clinicFiles: MockClinicFile[];
  prescriptions: MockPrescription[];
};

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function jitter(seed: number, i: number, base: number, spread: number): string {
  const v = base + (((seed + i * 17) % 1000) / 1000 - 0.5) * spread;
  return v.toFixed(1);
}

const PATHOLOGISTS = [
  "Priya K. Reddy, MD, FCAP",
  "Jonathan M. Hale, MD",
  "Ananya Krishnan, MBBS, MD",
  "Robert Ellison, DO, FCAP",
];

const RADIOLOGISTS = [
  "Michael S. Chen, MD, FSAR",
  "Elena Vasquez, MD",
  "Rajesh Malhotra, MD",
  "David Osei, MD, PhD",
  "Priya Ramanathan, MD",
];

function staffByHash(seed: string, pool: string[]): string {
  return pool[hashStr(seed) % pool.length]!;
}

function orderingDepartmentFromWard(ward: string): string {
  const w = ward.toLowerCase();
  if (w.includes("emergency")) return "Emergency Department";
  if (w.includes("cardio") || w.includes("cv")) return "Cardiology";
  if (w.includes("surgery") || w.includes("surgical")) return "General Surgery";
  return "Hospital Medicine";
}

function buildCbcRows(seed: string): LabAnalyteRow[] {
  const h = hashStr(seed);
  const wbc = jitter(h, 1, 7.8, 3);
  const rbc = jitter(h, 2, 4.7, 0.6);
  const hgb = jitter(h, 3, 13.2, 2);
  const hct = (parseFloat(hgb) * 2.95).toFixed(1);
  const mcv = String(82 + (h % 10));
  const mch = String(29 + (h % 4));
  const mchc = String(33 + (h % 3));
  const rdw = (13.1 + ((h >> 2) % 15) / 10).toFixed(1);
  const plt = String(180 + (h % 80));
  const mpv = (9.2 + ((h >> 4) % 8) / 10).toFixed(1);
  const wbcN = parseFloat(wbc);
  const neut = wbcN > 11 ? 72 + (h % 8) : 58 + (h % 12);
  const lymph = wbcN > 11 ? 18 + (h % 6) : 28 + (h % 8);
  const mono = String(6 + (h % 4));
  const eos = String(2 + (h % 3));
  const baso = String(0 + (h % 2));
  return [
    { code: "6690-2", name: "WBC", result: wbc, unit: "10³/µL", refInterval: "4.5–11.0", flag: wbcN > 11 ? "*" : "" },
    { code: "789-8", name: "RBC", result: rbc, unit: "10⁶/µL", refInterval: "4.2–5.8", flag: "" },
    { code: "718-7", name: "Hemoglobin", result: hgb, unit: "g/dL", refInterval: "12.0–16.0", flag: parseFloat(hgb) < 12 ? "L" : "" },
    { code: "4544-3", name: "Hematocrit", result: hct, unit: "%", refInterval: "36–46", flag: "" },
    { code: "787-2", name: "MCV", result: mcv, unit: "fL", refInterval: "80–96", flag: "" },
    { code: "785-6", name: "MCH", result: mch, unit: "pg", refInterval: "27–33", flag: "" },
    { code: "786-4", name: "MCHC", result: mchc, unit: "g/dL", refInterval: "32–36", flag: "" },
    { code: "788-0", name: "RDW-CV", result: rdw, unit: "%", refInterval: "11.5–14.5", flag: "" },
    { code: "777-3", name: "Platelets", result: plt, unit: "10³/µL", refInterval: "150–400", flag: "" },
    { code: "32623-1", name: "MPV", result: mpv, unit: "fL", refInterval: "7.4–10.4", flag: "" },
    { code: "751-8", name: "Neutrophils (auto)", result: String(neut), unit: "%", refInterval: "40–70", flag: "" },
    { code: "731-0", name: "Lymphocytes (auto)", result: String(lymph), unit: "%", refInterval: "20–45", flag: "" },
    { code: "742-7", name: "Monocytes (auto)", result: mono, unit: "%", refInterval: "2–10", flag: "" },
    { code: "711-2", name: "Eosinophils (auto)", result: eos, unit: "%", refInterval: "0–6", flag: "" },
    { code: "704-7", name: "Basophils (auto)", result: baso, unit: "%", refInterval: "0–2", flag: "" },
  ];
}

function buildBmpRows(seed: string): LabAnalyteRow[] {
  const h = hashStr(seed + "bmp");
  const na = (138 + (h % 5) - 2).toFixed(0);
  const k = (4.0 + ((h >> 3) % 6) / 10).toFixed(1);
  const cl = (102 + (h % 6)).toFixed(0);
  const co2 = (25 + (h % 6)).toFixed(0);
  const bun = (14 + (h % 10)).toFixed(0);
  const cr = (0.85 + ((h >> 5) % 15) / 100).toFixed(2);
  const glu = (102 + (h % 40)).toFixed(0);
  const ca = (9.2 + ((h >> 6) % 10) / 10).toFixed(1);
  const egfr = String(Math.max(45, 95 - (h % 35)));
  return [
    { code: "2951-2", name: "Sodium", result: na, unit: "mmol/L", refInterval: "136–145", flag: "" },
    { code: "2823-3", name: "Potassium", result: k, unit: "mmol/L", refInterval: "3.5–5.1", flag: "" },
    { code: "2075-0", name: "Chloride", result: cl, unit: "mmol/L", refInterval: "98–107", flag: "" },
    { code: "2028-9", name: "CO₂ (total)", result: co2, unit: "mmol/L", refInterval: "22–29", flag: "" },
    { code: "3094-0", name: "BUN", result: bun, unit: "mg/dL", refInterval: "7–20", flag: "" },
    { code: "2160-0", name: "Creatinine", result: cr, unit: "mg/dL", refInterval: "0.6–1.2", flag: parseFloat(cr) > 1.2 ? "H" : "" },
    { code: "33914-3", name: "eGFR (CKD-EPI 2021)", result: egfr, unit: "mL/min/1.73m²", refInterval: "≥60", flag: parseInt(egfr, 10) < 60 ? "L" : "" },
    { code: "17861-6", name: "Calcium, total", result: ca, unit: "mg/dL", refInterval: "8.5–10.2", flag: "" },
    { code: "2345-7", name: "Glucose, random", result: glu, unit: "mg/dL", refInterval: "70–99", flag: parseFloat(glu) >= 100 ? "*" : "" },
  ];
}

function buildLftRows(seed: string): LabAnalyteRow[] {
  const h = hashStr(seed + "lft");
  const alt = (28 + (h % 45)).toFixed(0);
  const ast = (32 + (h % 40)).toFixed(0);
  const tbil = (0.7 + ((h >> 2) % 12) / 10).toFixed(1);
  const alp = (72 + (h % 60)).toFixed(0);
  const alb = (4.0 + ((h >> 4) % 8) / 10).toFixed(1);
  const tp = (6.8 + ((h >> 5) % 10) / 10).toFixed(1);
  return [
    { code: "1742-6", name: "ALT (SGPT)", result: alt, unit: "U/L", refInterval: "7–56", flag: parseFloat(alt) > 56 ? "H" : "" },
    { code: "1920-8", name: "AST (SGOT)", result: ast, unit: "U/L", refInterval: "10–40", flag: parseFloat(ast) > 40 ? "H" : "" },
    { code: "1975-2", name: "Bilirubin, total", result: tbil, unit: "mg/dL", refInterval: "0.2–1.2", flag: "" },
    { code: "6768-6", name: "Alkaline phosphatase", result: alp, unit: "U/L", refInterval: "44–147", flag: "" },
    { code: "1751-7", name: "Albumin", result: alb, unit: "g/dL", refInterval: "3.5–5.2", flag: "" },
    { code: "2885-2", name: "Protein, total", result: tp, unit: "g/dL", refInterval: "6.0–8.3", flag: "" },
  ];
}

function buildCoagRows(seed: string): LabAnalyteRow[] {
  const h = hashStr(seed + "coag");
  const inr = (1.0 + ((h % 15) / 100)).toFixed(2);
  const pt = (12.4 + ((h >> 3) % 8) / 10).toFixed(1);
  const aptt = (28 + (h % 8)).toFixed(0);
  return [
    { code: "6301-6", name: "INR", result: inr, unit: "ratio", refInterval: "0.9–1.1", flag: parseFloat(inr) > 1.2 ? "H" : "" },
    { code: "5902-2", name: "Prothrombin time", result: pt, unit: "sec", refInterval: "11.0–13.5", flag: "" },
    { code: "14979-9", name: "aPTT", result: aptt, unit: "sec", refInterval: "25–35", flag: "" },
  ];
}

function buildInflammatoryRows(seed: string): LabAnalyteRow[] {
  const h = hashStr(seed + "crp");
  const crp = (6 + (h % 120)).toFixed(1);
  const lac = (1.1 + ((h >> 4) % 15) / 10).toFixed(1);
  return [
    { code: "1988-5", name: "C-reactive protein", result: crp, unit: "mg/L", refInterval: "<8.0", flag: parseFloat(crp) >= 8 ? "*" : "" },
    { code: "32693-4", name: "Lactate", result: lac, unit: "mmol/L", refInterval: "0.5–2.0", flag: parseFloat(lac) > 2 ? "H" : "" },
  ];
}

function buildHba1cRow(seed: string): LabAnalyteRow[] {
  const h = hashStr(seed + "a1c");
  const v = (5.9 + ((h % 25) / 10)).toFixed(1);
  return [{ code: "4548-4", name: "Hemoglobin A1c", result: v, unit: "%", refInterval: "<5.7", flag: parseFloat(v) >= 5.7 ? "*" : "" }];
}

function panelRowsForLab(p: EhrPatient, lab: EhrLabResult, index: number): LabAnalyteRow[] {
  const key = `${p.uhid}|${lab.panel}|${index}`;
  const t = `${lab.panel} ${lab.impression}`.toLowerCase();
  const probs = getProblemList(p)
    .map((x) => x.description)
    .join(" ")
    .toLowerCase();
  const rows: LabAnalyteRow[] = [];

  const erLike = /\ber\b|emergency|er panel|er labs/i.test(t);
  const wantCbc =
    t.includes("cbc") ||
    t.includes("hemoglobin") ||
    t.includes("wbc") ||
    t.includes("platelet") ||
    t.includes("coag") ||
    t.includes("admission") ||
    erLike;
  const wantBmp =
    t.includes("renal") ||
    t.includes("bmp") ||
    t.includes("metabolic") ||
    t.includes("electrolyte") ||
    t.includes("basic metabolic") ||
    t.includes("admission") ||
    erLike;
  const wantLft =
    t.includes("lft") || t.includes("liver") || t.includes("hepatic") || probs.includes("chole") || probs.includes("gall");
  const wantCoag =
    t.includes("coag") || probs.includes("coronary") || probs.includes("cabg") || t.includes("pre-op");
  const wantInflam =
    t.includes("er") || probs.includes("append") || t.includes("crp") || t.includes("inflammatory");
  const wantA1c = probs.includes("diabetes") || probs.includes("dm") || t.includes("hba1c");

  if (wantCbc) rows.push(...buildCbcRows(key));
  if (wantBmp) rows.push(...buildBmpRows(key));
  if (wantLft) rows.push(...buildLftRows(key));
  if (wantCoag) rows.push(...buildCoagRows(key));
  if (wantInflam) rows.push(...buildInflammatoryRows(key));
  if (wantA1c) rows.push(...buildHba1cRow(key));

  if (rows.length > 0) return rows;
  return [...buildCbcRows(key).slice(0, 8), ...buildBmpRows(key).slice(0, 6)];
}

function buildLabNarrativeComment(p: EhrPatient, lab: EhrLabResult, rows: LabAnalyteRow[]): string {
  const flagged = rows.filter((r) => r.flag);
  const clinicianLine = lab.impression.trim();
  const auto = `Automated screening: ${flagged.length} result(s) outside adult reference intervals or marked for physician review. Delta check performed against prior values on file (simulated). No critical values released to nursing without callback in this demonstration dataset.`;
  return `${clinicianLine}\n\n${auto}\n\nCorrelation with clinical findings and medication list is recommended before operative clearance.`;
}

function labReportFromResult(p: EhrPatient, lab: EhrLabResult, index: number): MockLabReport {
  const acc = `CGH-LAB-${hashStr(p.uhid + lab.panel + String(index)).toString(36).toUpperCase().slice(0, 8)}`;
  const ord = `ORD-CGH-${lab.collectedAt.replace(/-/g, "")}-${(hashStr(p.uhid + String(index)) % 90000).toString().padStart(5, "0")}`;
  const rows = panelRowsForLab(p, lab, index);
  const path = staffByHash(p.uhid + lab.panel, PATHOLOGISTS);
  const ward = p.ward.toLowerCase();
  const panelLower = lab.panel.toLowerCase();
  const stat = ward.includes("emergency") || panelLower.includes("er") || panelLower.includes("stat");
  const priority: "Routine" | "STAT" = stat ? "STAT" : "Routine";
  const dept = orderingDepartmentFromWard(p.ward);
  const collectedLoc =
    ward.includes("emergency") || ward.includes("er")
      ? "ED triage bay 3 — peripheral venipuncture by phlebotomy"
      : `${p.ward} — bedside draw by nursing (two-site ID verified)`;
  const specimen =
    "EDTA whole blood (lavender, 4 mL) + serum separator tube SST (gold, 5 mL). Specimen accepted in Core Lab receiving; hemolysis index 0 (none), lipemia 0, icterus trace (non-interfering).";
  const clinicalInfo = `ICD-10-CM indications on requisition: ${problemListClinicalString(p)}. Clinical question: "${lab.panel}" — ordered for pre-operative / inpatient risk stratification.`;
  const resulted = lab.collectedAt;
  return {
    id: `lr-${p.uhid}-${index}`,
    accession: acc,
    orderNumber: ord,
    panelTitle: lab.panel,
    specimen,
    collectedAt: `${lab.collectedAt} 06:38`,
    receivedInLabAt: `${lab.collectedAt} 06:51`,
    resultedAt: `${resulted} ${stat ? "07:44" : "09:22"}`,
    priority,
    orderingProvider: `${p.attendingPhysician} · ${dept}`,
    orderingDepartment: dept,
    collectedLocation: collectedLoc,
    clinicalInfo,
    verifiedBy: `Final verification — Core chemistry / hematology auto-release queue. Technical director on-call acknowledged for ${priority} workload.`,
    pathologistOfRecord: path,
    performingLaboratory:
      "City General Hospital · Department of Pathology & Laboratory Medicine · Main campus Core Lab (CLIA #99MOCK0000) · 400 Mock Street, Metro City.",
    instrumentLine:
      "Analytical platforms: Beckman Coulter DxH 900 (CBC/diff), AU5800 chemistry module (electrolytes, hepatic, renal), Stago STA-R Evolution (coagulation where ordered). Daily QC: CGH-QC-2026-04-A/B/C; Westgard rules in control.",
    methodSummary:
      "Specimen processing per institutional standard operating procedure LAB-SOP-14 (rev. 11). Results reported in SI/conventional units as listed; pediatric and pregnancy-specific intervals not applied (adult inpatient).",
    rows,
    interpretiveComment: buildLabNarrativeComment(p, lab, rows),
    regulatoryFootnote:
      "This report is generated for software demonstration only. Patient identifiers and values are fictional. Not for clinical use, billing, or medical decision-making.",
  };
}

const IMAGING_KINDS = new Set(["USG", "CT", "MRI", "ECHO", "ANGIOGRAPHY"]);

function imagingStudyLabel(kind: EhrDocument["kind"], title: string): { modality: string; cpt: string } {
  const tl = title.toLowerCase();
  if (kind === "USG") {
    if (tl.includes("append")) return { modality: "Ultrasound", cpt: "76705 — Ultrasound, retroperitoneal (e.g., renal, aorta, nodes), real time with image documentation" };
    return { modality: "Ultrasound", cpt: "76700 — Ultrasound, retroperitoneal, complete (real time with image documentation)" };
  }
  if (kind === "CT") return { modality: "Computed tomography", cpt: "74176 — CT abdomen and pelvis without contrast" };
  if (kind === "MRI") return { modality: "Magnetic resonance imaging", cpt: "74181 — MRI abdomen without contrast" };
  if (kind === "ECHO") return { modality: "Echocardiography", cpt: "93306 — Echo, transthoracic, complete" };
  return { modality: "Special procedures", cpt: "93454 — Catheter placement(s), coronary diagnostic" };
}

function buildImagingBody(p: EhrPatient, d: EhrDocument): { technique: string; findings: string; impression: string } {
  const h = hashStr(p.uhid + d.id);
  const summary = d.summary.trim();
  const tl = d.title.toLowerCase();
  const sl = summary.toLowerCase();

  if (d.kind === "USG" && (tl.includes("append") || sl.includes("append"))) {
    const apDiam = 8 + (h % 5);
    return {
      technique:
        "Grayscale and color Doppler sonography of the right lower quadrant using a high-frequency linear array transducer (10–14 MHz). Compression technique applied with graded transducer pressure. Adjacent bowel loops and iliac vessels evaluated for secondary signs.",
      findings: `Right lower quadrant:\n• Appendix identified in the expected anatomic location. Outer wall-to-wall diameter measures approximately ${apDiam} mm (upper limit of normal for this technique typically ≤6 mm when fully compressible).\n• The appendix is non-compressible along a length of ≥5 mm with preserved but altered wall echogenicity.\n• Periappendiceal hyperechoic fat stranding is present. A small volume of complex free fluid is seen adjacent to the tip (non-quantified).\n• No organized abscess cavity identified on this limited survey.\n\nBladder: partially distended; unremarkable wall thickness.\n\nRemainder of limited survey: no free air identified; iliac vessels patent by color Doppler.\n\nAttending clinician correlation: ${summary}`,
      impression:
        "Sonographic findings compatible with acute appendicitis in the appropriate clinical setting. Recommend surgical consultation and correlation with laboratory inflammatory markers. If high clinical suspicion persists with nondiagnostic ultrasound, consider CT per institutional algorithm.",
    };
  }

  if (d.kind === "USG") {
    const cbd = 4 + (h % 4);
    const wall = (2.8 + (h % 15) / 10).toFixed(1);
    return {
      technique:
        "Real-time sonography of the abdomen with harmonic imaging. Right upper quadrant evaluation includes gallbladder long- and short-axis imaging, Murphy sign assessment, and common bile duct (CBD) measurement from porta hepatis to pancreatic head interface. Color and spectral Doppler used to assess hepatic vasculature as indicated.",
      findings: `Liver: homogeneous echotexture without focal mass lesion identified on this survey. Main portal vein hepatopetal flow.\n\nGallbladder: distended. Multiple echogenic foci within the lumen with posterior acoustic shadowing consistent with cholelithiasis. Wall thickness measures up to ${wall} mm; no pericholecystic fluid collection or sonographic Murphy sign captured on this static report (clinical correlation advised).\n\nCommon bile duct: non-dilated, measuring up to ${cbd} mm inner diameter (method: inner wall to inner wall).\n\nPancreas: visualized portions without ductal dilatation on limited survey.\n\nKidneys: symmetric without hydronephrosis.\n\nClinical note excerpt on file: ${summary}`,
      impression:
        "Cholelithiasis without sonographic evidence of common bile duct dilatation on this examination. Gallbladder wall thickening may reflect chronic changes versus early inflammatory change—clinical correlation recommended. No ascites.",
    };
  }

  if (d.kind === "ECHO") {
    const lvef = 38 + (h % 18);
    return {
      technique:
        "Complete two-dimensional transthoracic echocardiogram with spectral and color Doppler. Images obtained from standard parasternal, apical, and subcostal windows. Left ventricular ejection fraction estimated by visual biplane Simpson method where feasible.",
      findings: `Left ventricle: mild concentric remodeling. Global systolic function reduced with estimated LVEF ${lvef}% (visual estimation). Segmental wall motion abnormalities noted in a coronary distribution (details per prior cath correlation).\n\nLeft atrium: mildly dilated.\n\nRight ventricle: normal size and function.\n\nValves: mitral valve leaflets mildly thickened without severe regurgitation on color Doppler at Nyquist 50–60 cm/s. Aortic valve trileaflet with mild sclerosis without critical stenosis by velocity on this study. Tricuspid annular plane systolic excursion within low-normal range.\n\nEstimated right ventricular systolic pressure not formally calculated due to incomplete TR envelope.\n\nPericardium: no effusion.\n\nCardiology synopsis on chart: ${summary}`,
      impression:
        `Reduced LV systolic function (estimated LVEF ${lvef}%) with regional wall motion abnormalities suggestive of ischemic cardiomyopathy pattern. Mild mitral and aortic valve sclerosis. Findings should be integrated with invasive angiography and clinical status for revascularization planning.`,
    };
  }

  if (d.kind === "ANGIOGRAPHY") {
    return {
      technique:
        "Informed consent on file. Right femoral arterial access obtained under sterile conditions using ultrasound guidance. Judkins diagnostic catheters used for selective coronary angiography with standard orthogonal projections. Hemostasis achieved with figure-of-eight suture and bed rest protocol per cath lab policy.",
      findings: `Coronary circulation: Left main coronary artery: no significant stenosis.\n\nLAD: severe stenosis in the mid segment (estimated diameter stenosis 70–90% by visual); TIMI 3 flow distally.\n\nLCx: moderate disease in proximal segment; OM branch with focal high-grade lesion.\n\nRCA: moderate mid-vessel disease without occlusion.\n\nSYNTAX score not formally tabulated on this preliminary read; multidisciplinary heart team correlation recommended.\n\nLeft ventriculography: not performed / deferred per operator.\n\nCath lab impression documented on procedure sheet: ${summary}`,
      impression:
        "Multivessel coronary artery disease involving LAD and circumflex systems with hemodynamically significant LAD stenosis. Recommendations for revascularization (PCI vs CABG) per heart team discussion and guideline-directed medical therapy optimization.",
    };
  }

  if (d.kind === "CT" || d.kind === "MRI") {
    return {
      technique:
        d.kind === "CT"
          ? "Multidetector CT of the abdomen and pelvis without intravenous contrast. Images reconstructed at 3 mm slice thickness; coronal and sagittal reformations reviewed on PACS workstation."
          : "MRI of the abdomen without gadolinium contrast. Multiplanar multisequence acquisition including T1-weighted, T2-weighted with fat saturation, and diffusion-weighted sequences where applicable.",
      findings: `The provided clinical summary states: ${summary}\n\nOn this simulated read, solid organs demonstrate no discrete mass lesion measuring >1 cm on the available series. No free air. No pathologic fluid collection. Vascular structures patent to the level of imaging. Bowel gas pattern non-specific. Osseous structures without acute fracture.`,
      impression:
        "No acute intra-abdominal abnormality identified on this simulated report. Recommend clinical correlation and targeted imaging if symptoms persist.",
    };
  }

  return {
    technique: "Imaging performed per departmental protocol; full technical parameters archived in RIS/PACS.",
    findings: summary,
    impression: summary.endsWith(".") ? summary : `${summary}.`,
  };
}

function imagingFromDocument(p: EhrPatient, d: EhrDocument): MockImagingReport | null {
  if (!IMAGING_KINDS.has(d.kind)) return null;
  const { modality, cpt } = imagingStudyLabel(d.kind, d.title);
  const acc = `CGH-RAD-${hashStr(p.uhid + d.id).toString(36).toUpperCase().slice(0, 8)}`;
  const rad = staffByHash(d.id + p.uhid, RADIOLOGISTS);
  const body = buildImagingBody(p, d);
  const performed = `${d.effectiveDate} ${13 + (hashStr(d.id) % 5)}:${String(10 + (hashStr(d.id) % 49)).padStart(2, "0")}`;
  const reported = `${d.effectiveDate} ${16 + (hashStr(d.id + "r") % 3)}:${String(20 + (hashStr(d.id) % 39)).padStart(2, "0")}`;
  return {
    id: `img-${d.id}`,
    modality,
    studyTitle: d.title,
    cptLabel: cpt,
    accession: acc,
    performedAt: performed,
    reportedAt: reported,
    referringPhysician: p.attendingPhysician,
    clinicalHistory: `${p.age}-year-old ${p.sex} (MRN ${p.mrn}, encounter ${p.uhid}). Referring service: ${orderingDepartmentFromWard(p.ward)}. Documented problems: ${problemListClinicalString(p)}. Reason for study as entered on the order: evaluation of symptoms and pre-interventional planning per treating team.`,
    comparison: "No prior imaging available for comparison at this facility on PACS at time of dictation (simulated index).",
    technique: body.technique,
    findings: body.findings,
    impression: body.impression.endsWith(".") ? body.impression : `${body.impression}.`,
    dictatedBy: `${rad} · Staff Radiologist`,
    electronicallySigned: `Electronically signed ${reported} · ${rad} · NPI 1${(hashStr(rad) % 9000000000).toString().padStart(9, "0")} (demonstration record)`,
    addendumLine: "Addendum: None. Critical result notification per institutional policy: not applicable for this simulated dataset.",
  };
}

function vitalsLineForChart(p: EhrPatient): string {
  const h = hashStr(p.uhid + p.admissionDate);
  const sbp = 118 + (h % 28);
  const dbp = 72 + (h % 14);
  const hr = 64 + (h % 28);
  const rr = 14 + (h % 6);
  const spo = 94 + (h % 6);
  const temp = (36.4 + (h % 12) / 10).toFixed(1);
  return `Vitals (most recent documented set, automated cuff unless noted): BP ${sbp}/${dbp} mmHg · HR ${hr} bpm · RR ${rr} /min · SpO₂ ${spo}% on room air · Temp ${temp} °C (oral). Pain score 3/10 at rest (numeric rating scale).`;
}

function soapSectionsFromDocument(p: EhrPatient, d: EhrDocument): MockClinicFile {
  const folder: MockClinicFile["folder"] =
    d.kind === "ID_PROOF" || d.kind === "INSURANCE_CARD" ? "Registration" : "Clinical";
  const docType =
    d.kind === "SURGEON_NOTE"
      ? "Surgical consultation"
      : d.kind === "DISCHARGE_SUMMARY"
        ? "Discharge summary"
        : d.kind === "LAB_PANEL"
          ? "Laboratory summary (scanned)"
          : d.kind === "INSURANCE_CARD"
            ? "Coverage verification scan"
            : d.kind === "ID_PROOF"
              ? "Government ID"
              : "Clinical document";

  const npi = `1${(hashStr(p.uhid + d.id) % 9000000000).toString().padStart(9, "0")}`;
  const cosignerLine = `Electronically authenticated · ${p.attendingPhysician} · NPI ${npi} · COSIGN_OK`;
  const attestationLine = `Document integrity: SHA-256 placeholder checksum · Source HIS document id ${d.id.toUpperCase()} · Rendered for demonstration`;

  if (d.kind === "ID_PROOF") {
    return {
      id: `cf-${d.id}`,
      folder,
      displayName: `${d.title}.pdf`,
      docType,
      authoredAt: `${d.effectiveDate} 08:06`,
      encounterType: "Registration / identity verification",
      cosignerLine: `Verified by Admitting Clerk #${(hashStr(p.uhid) % 9000).toString().padStart(4, "0")} · two-identifier rule attested`,
      attestationLine,
      sections: [
        {
          heading: "Document type",
          body: "Government-issued photo identification on file per hospital financial clearance policy FIN-REG-03.",
        },
        {
          heading: "Verification narrative",
          body: `${d.summary}\n\nLegal name on ID compared verbally and visually to registration intake for ${p.name}. MRN ${p.mrn} assigned and reconciled to encounter ${p.uhid}. Copy retained in secure document imaging repository.`,
        },
        {
          heading: "Release of information",
          body: "Patient instructed that demographic data may be shared with payer for eligibility and pre-authorisation purposes. Signature on file (electronic capture at kiosk).",
        },
      ],
    };
  }

  if (d.kind === "INSURANCE_CARD") {
    return {
      id: `cf-${d.id}`,
      folder,
      displayName: `${d.title}.pdf`,
      docType,
      authoredAt: `${d.effectiveDate} 08:12`,
      encounterType: "Payer / benefits verification",
      cosignerLine: `Benefits specialist · Extension 440-${(hashStr(p.policyNumberOnFile) % 90).toString().padStart(2, "0")}`,
      attestationLine,
      sections: [
        {
          heading: "Member & policy",
          body: `Subscriber / patient: ${p.name}. Policy number on card: ${p.policyNumberOnFile}. Payer: ${p.insurerOnFile}. e-card image timestamp aligned to admission date ${p.admissionDate}.`,
        },
        {
          heading: "Coverage narrative",
          body: `${d.summary}\n\nCashless / pre-auth channel confirmed per payer portal response (simulated). Copay and sub-limits not adjudicated in this prototype view.`,
        },
        {
          heading: "Authorisation queue",
          body: "PA case reference will be generated upon submission of clinical packet. TPA routing per insurer directory on file.",
        },
      ],
    };
  }

  const hpi = `${p.name} is a ${p.age}-year-old ${p.sex.toLowerCase()} admitted to ${p.ward} on ${p.admissionDate} with active problems including ${problemListClinicalString(p)}. Interval history since admission is reflected in the treating note below and cross-referenced to nursing flowsheet entries.\n\n${d.summary}\n\nConservative / medical management prior to definitive intervention is documented as ${p.conservativeWeeksDocumented} week(s) where applicable to this pathway.`;

  const objective = `${vitalsLineForChart(p)}\n\nPhysical examination (focused, problem-oriented): General — alert, cooperative, mild distress consistent with presenting complaint. Cardiovascular — regular rate and rhythm; no murmur appreciated on brief survey. Pulmonary — clear to auscultation bilaterally on anterior exam. Abdomen — soft; appropriate focal tenderness per service documentation (see primary team note). Extremities — no edema. Skin — warm and dry.\n\nData review: pertinent laboratory and imaging results available in the electronic chart at time of this note and reviewed by the author.`;

  const assessmentPlan = `Assessment:\n${getProblemList(p).map((x, i) => `${i + 1}. ${formatProblemDxLine(x)} — stable / active per current inpatient course (see problem list).`).join("\n")}\n\nPlan:\n1. Continue NPO / diet and activity per primary service orders.\n2. Serial clinical monitoring; notify covering physician for uncontrolled pain, fever >38.3°C, or new cardiopulmonary symptoms.\n3. Optimise chronic medications home list against inpatient formulary; pharmacy consult as needed.\n4. Pre-operative risk mitigation and informed consent per institutional standards when procedure scheduled.\n5. Discharge planning to begin once clinical milestones met.\n\nSigned electronically on ${d.effectiveDate} at 11:20 — ${p.attendingPhysician}.`;

  const sections: { heading: string; body: string }[] =
    d.kind === "LAB_PANEL"
      ? [
          {
            heading: "Scanned document summary",
            body: `External or interfaced laboratory packet indexed to encounter ${p.uhid}. Indexing note: ${d.summary}`,
          },
          {
            heading: "Clinical correlation",
            body: `Results should be interpreted in the context of ${problemListClinicalString(p)}. Trending values recommended when abnormal analytes are present.`,
          },
          {
            heading: "Scan metadata",
            body: `Batch scan operator ID LAB-SCAN-${(hashStr(d.id) % 5000).toString().padStart(4, "0")} · DPI 300 · OCR-assisted indexing disabled for PHI mock dataset.`,
          },
        ]
      : [
          {
            heading: "Chief complaint / reason for encounter",
            body: getProblemList(p)[0]
              ? `Inpatient management for ${formatProblemDxLine(getProblemList(p)[0]!)}; additional problems as listed.`
              : "Inpatient evaluation and management.",
          },
          { heading: "History of present illness", body: hpi },
          { heading: "Past medical / surgical / social (chart abstraction)", body: `Problems (coded): ${getProblemList(p).map(formatProblemDxLine).join("; ")}.\nAllergies: NKDA on file (verify with patient each shift).\nSocial: tobacco/alcohol/substance use per intake — not re-documented in this note excerpt.` },
          { heading: "Objective", body: objective },
          { heading: "Assessment & plan", body: assessmentPlan },
        ];

  return {
    id: `cf-${d.id}`,
    folder,
    displayName: `${d.title}.pdf`,
    docType,
    authoredAt: `${d.effectiveDate} 11:20`,
    encounterType: d.kind === "SURGEON_NOTE" ? "Inpatient consultation" : "Inpatient progress / administrative",
    cosignerLine,
    attestationLine,
    sections,
  };
}

function fileFromSpecialistNote(p: EhrPatient, n: EhrSpecialistNote, i: number): MockClinicFile {
  const npi = `1${(hashStr(p.uhid + n.specialty + String(i)) % 9000000000).toString().padStart(9, "0")}`;
  return {
    id: `cf-sn-${i}`,
    folder: "Clinical",
    displayName: `${n.specialty} inpatient note — ${n.dated}.pdf`,
    docType: "Progress note (SOAP)",
    authoredAt: `${n.dated} 09:05`,
    encounterType: "Inpatient specialty follow-up",
    cosignerLine: n.signed
      ? `Attending attestation · ${p.attendingPhysician} · NPI ${npi} · Co-signature meets medical staff bylaws`
      : "Resident / fellow draft — pending attending attestation (routing queue SPE-NOTE-442)",
    attestationLine: `Note filed under encounter ${p.uhid} · Cosign deadline per policy: 24h (simulated)`,
    sections: [
      {
        heading: "Subjective",
        body: `${p.name} (${p.mrn}) seen on inpatient ${n.specialty} service. Patient reports symptoms consistent with documented admission diagnosis; interval events per nursing handoff reviewed. No new neurologic deficit volunteered. Tolerating diet / NPO status per primary team. Questions addressed regarding proposed procedure and expected recovery.`,
      },
      {
        heading: "Objective",
        body: `${vitalsLineForChart(p)}\n\nFocused examination: pertinent positives and negatives documented in primary team note; specialty-specific exam performed within scope of this encounter (cardiopulmonary and relevant regional exam). Reviewed available telemetry, intake/output trends, and pertinent labs/imaging through ${n.dated}.`,
      },
      {
        heading: "Assessment",
        body: `${n.headline}\n\nProblems correlated to ICD-10-CM list on chart: ${problemListClinicalString(p)}.`,
      },
      {
        heading: "Plan",
        body: `1. Continue inpatient orders coordinated with ${p.attendingPhysician}.\n2. Optimise perioperative risk factors; medication reconciliation completed in CPOE.\n3. Patient/family education provided regarding procedure risks, benefits, and alternatives; questions answered.\n4. Disposition pending clinical trajectory and OR schedule.\n\n${n.signed ? `Electronically signed — ${p.attendingPhysician}` : "Awaiting attending electronic signature for billing compliance."}`,
      },
    ],
  };
}

function mockNdc(medSeed: string): string {
  const n = hashStr(medSeed) % 100000000000;
  return `${String(49999 + (hashStr(medSeed) % 50000)).padStart(5, "0")}-${String(n % 10000).padStart(4, "0")}-${String((n >> 4) % 10000).padStart(4, "0")}`;
}

function buildPrescriptions(p: EhrPatient): MockPrescription[] {
  const t = getProblemList(p)
    .map((x) => `${x.description} ${x.icd10}`)
    .join(" ")
    .toLowerCase();
  const baseDate = p.admissionDate;
  const rx: MockPrescription[] = [];
  let n = hashStr(p.uhid) % 900000 + 100000;

  const push = (args: {
    med: string;
    gen: string;
    strength: string;
    form: string;
    route: string;
    sig: string;
    qty: string;
    days: number;
    unit: string;
    refills: number;
    indication: string;
  }) => {
    n += 1;
    const medKey = `${p.uhid}|${args.med}`;
    rx.push({
      id: `rx-${n}`,
      rxNumber: `${n}`,
      writtenAt: `${baseDate} 08:22`,
      medication: args.med,
      genericName: args.gen,
      strength: args.strength,
      doseForm: args.form,
      route: args.route,
      sigPatient: args.sig,
      quantityDispensed: args.qty,
      daysSupply: args.days,
      dispenseUnit: args.unit,
      ndc: mockNdc(medKey),
      refillsAuthorized: args.refills,
      indication: args.indication,
      prescriber: `${p.attendingPhysician}, MD`,
      deaDisplay: `FA${(hashStr(medKey) % 9000000).toString().padStart(7, "0")}-CGH (demo DEA format)`,
      status: "Active — verified against allergy profile (NKDA)",
      pharmacyName: "City General Hospital Inpatient Pharmacy",
      pharmacyPhone: "+1 (555) 010-7722",
      pharmacyAddress: "400 Mock Street, Metro City, ST 00000 · Window IPD-2 (24h)",
    });
  };

  if (t.includes("diabetes") || t.includes("dm")) {
    push({
      med: "Glucophage",
      gen: "Metformin hydrochloride",
      strength: "500 mg",
      form: "film-coated tablet",
      route: "Oral",
      sig: "Take 1 tablet (500 mg) by mouth twice daily with breakfast and evening meal. Swallow whole; do not crush.",
      qty: "180",
      days: 90,
      unit: "tablets",
      refills: 3,
      indication: "Type 2 diabetes mellitus — adjunct to diet and exercise (E11.9)",
    });
  }
  if (t.includes("hypertension") || t.includes("htn") || t.includes("blood pressure")) {
    push({
      med: "Norvasc",
      gen: "Amlodipine besylate",
      strength: "5 mg",
      form: "tablet",
      route: "Oral",
      sig: "Take 1 tablet by mouth once daily. May be taken without regard to meals.",
      qty: "90",
      days: 90,
      unit: "tablets",
      refills: 3,
      indication: "Essential hypertension — maintenance therapy (I10)",
    });
  }
  if (t.includes("chole") || t.includes("gall") || t.includes("biliary")) {
    push({
      med: "Tylenol",
      gen: "Acetaminophen",
      strength: "650 mg",
      form: "tablet",
      route: "Oral",
      sig: "Take 1 tablet by mouth every 6 hours as needed for mild to moderate pain. Maximum 3 grams acetaminophen from all sources in 24 hours unless directed by physician.",
      qty: "40",
      days: 10,
      unit: "tablets",
      refills: 0,
      indication: "Symptomatic biliary colic / perioperative analgesia (K80.20)",
    });
    push({
      med: "Zofran ODT",
      gen: "Ondansetron",
      strength: "4 mg",
      form: "orally disintegrating tablet",
      route: "Oral",
      sig: "Place 1 tablet on the tongue and allow to dissolve every 8 hours as needed for nausea or vomiting.",
      qty: "15",
      days: 5,
      unit: "tablets",
      refills: 0,
      indication: "Nausea associated with biliary disease / perioperative care",
    });
  }
  if (t.includes("pneumonia")) {
    push({
      med: "Rocephin",
      gen: "Ceftriaxone sodium",
      strength: "1 g",
      form: "powder for IV solution",
      route: "Intravenous",
      sig: "Reconstitute per pharmacy protocol. Infuse IV over 30 minutes once every 24 hours while inpatient.",
      qty: "7",
      days: 7,
      unit: "vials",
      refills: 0,
      indication: "Community-acquired pneumonia — empiric therapy (J18.9)",
    });
  }
  if (t.includes("cad") || t.includes("coronary") || t.includes("vessel")) {
    push({
      med: "Plavix",
      gen: "Clopidogrel bisulfate",
      strength: "75 mg",
      form: "tablet",
      route: "Oral",
      sig: "Take 1 tablet by mouth once daily without regard to food. Do not discontinue without cardiology instruction.",
      qty: "90",
      days: 90,
      unit: "tablets",
      refills: 2,
      indication: "Atherosclerotic cardiovascular disease / post-PCI pathway (I25.10)",
    });
    push({
      med: "Lipitor",
      gen: "Atorvastatin calcium",
      strength: "40 mg",
      form: "tablet",
      route: "Oral",
      sig: "Take 1 tablet by mouth at bedtime for high cholesterol / secondary prevention.",
      qty: "90",
      days: 90,
      unit: "tablets",
      refills: 2,
      indication: "Hyperlipidemia / ASCVD risk reduction",
    });
  }
  if (t.includes("append")) {
    push({
      med: "Zosyn",
      gen: "Piperacillin and tazobactam",
      strength: "3.375 g",
      form: "powder for injection",
      route: "Intravenous",
      sig: "After reconstitution and dilution per pharmacy, infuse IV every 6 hours while inpatient for perioperative antimicrobial coverage.",
      qty: "16",
      days: 4,
      unit: "vials",
      refills: 0,
      indication: "Acute appendicitis — perioperative antibiotics (K35.80)",
    });
    push({
      med: "Morphine sulfate injection",
      gen: "Morphine sulfate",
      strength: "2 mg/mL",
      form: "injectable (hospital syringe)",
      route: "Intravenous",
      sig: "2–4 mg IV every 2–3 hours as needed for severe pain per nursing protocol and physician order set (max cumulative dose per shift per opioid policy).",
      qty: "10",
      days: 2,
      unit: "doses (unit-dose)",
      refills: 0,
      indication: "Acute abdominal pain — inpatient only",
    });
  }

  if (rx.length === 0) {
    push({
      med: "0.9% Sodium Chloride (NS)",
      gen: "Sodium chloride 0.9%",
      strength: "1000 mL",
      form: "IV infusion bag",
      route: "Intravenous",
      sig: "Infuse at 100 mL/hr via infusion pump for maintenance fluid; adjust rate per I/O and clinical response.",
      qty: "4",
      days: 2,
      unit: "bags",
      refills: 0,
      indication: "Maintenance intravenous fluids — general inpatient",
    });
  }
  return rx;
}

function admissionLabIfEmpty(p: EhrPatient): MockLabReport[] {
  if (p.labs.length > 0) return [];
  const synthetic: EhrLabResult = {
    panel: "Admission baseline — CBC & metabolic profile",
    collectedAt: p.admissionDate,
    impression:
      "No structured lab rows on this mock chart; synthetic admission panel generated for simulator display only. Values are not clinically validated.",
  };
  return [labReportFromResult(p, synthetic, 0)];
}

export function buildClinicalArtifactsView(p: EhrPatient): ClinicalArtifactsView {
  const labReports = [...p.labs.map((lab, i) => labReportFromResult(p, lab, i)), ...admissionLabIfEmpty(p)];

  const imagingReports = p.documents.map((d) => imagingFromDocument(p, d)).filter((x): x is MockImagingReport => x != null);

  const clinicFiles: MockClinicFile[] = [
    ...p.documents.filter((d) => !IMAGING_KINDS.has(d.kind)).map((d) => soapSectionsFromDocument(p, d)),
    ...p.specialistNotes.map((n, i) => fileFromSpecialistNote(p, n, i)),
  ];

  const prescriptions = buildPrescriptions(p);

  return { labReports, imagingReports, clinicFiles, prescriptions };
}
