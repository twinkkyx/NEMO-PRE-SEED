import type { EhrPatient, EhrProblemRow } from "@/lib/mock-ehr/types";

/**
 * Lightweight ICD-10-CM style codes for mock charts (not a complete coding engine).
 * Used when `problemList` is omitted so the simulator still shows billable-style rows.
 */
export function inferIcd10ForDiagnosis(description: string): string {
  const t = description.toLowerCase();
  const rules: [RegExp, string][] = [
    [/cholelithiasis|cholecyst|gallstone|biliary colic|symptomatic gall/i, "K80.20"],
    [/appendicitis|acute appendix/i, "K35.80"],
    [/inguinal hernia/i, "K40.90"],
    [/triple.?vessel|coronary artery disease|\bcad\b|stable angina|ischemic heart/i, "I25.10"],
    [/type 2 diabetes|t2dm|diabetes mellitus/i, "E11.9"],
    [/pneumonia|cap\b/i, "J18.9"],
    [/cellulitis/i, "L03.119"],
    [/ketosis|diabetic keto|uncontrolled t2dm/i, "E11.65"],
    [/fracture.*radius|radius.*fracture/i, "S52.501A"],
    [/acute kidney injury|\baki\b|prerenal/i, "N17.9"],
    [/typhoid/i, "A01.00"],
    [/alcoholic hepatitis/i, "K70.10"],
    [/ectopic pregnancy/i, "O00.9"],
    [/testicular torsion/i, "N44.0"],
    [/acute stroke|\bstroke\b/i, "I63.9"],
    [/urinary retention|\bbph\b/i, "N40.1"],
    [/cabg|coronary bypass/i, "Z95.1"],
    [/laparoscopic cholecystectomy/i, "K80.20"],
    [/\bsepsis\b|septic shock|severe sepsis/i, "A41.9"],
    [/heart failure|\bhfref\b|\bhfpef\b|reduced ef.*hf|hfr ef/i, "I50.23"],
    [/pulmonary emboli|pulmonary embolism|segmental pe/i, "I26.99"],
    [/gi bleed|variceal|hematemesis|melena|ugib/i, "K92.2"],
    [/pancreatitis/i, "K85.90"],
    [/asthma.*exacerb|severe exacerbation.*asthma|bronchial asthma/i, "J45.901"],
    [/rheumatoid arthritis|\bra\b.*flare/i, "M05.9"],
    [/renal colic|ureteric calculus|ureteral calcul/i, "N20.0"],
    [/bronchitis|acute bronch/i, "J20.9"],
    [/malaria|plasmodium/i, "B54"],
    [/dengue/i, "A90"],
    [/copd.*exacerb|chronic obstructive.*exacerb/i, "J44.1"],
    [/peritonitis/i, "K65.9"],
    [/elective.*knee|total knee|tka|osteoarthritis.*knee/i, "M17.11"],
    [/febrile neutropenia|neutropenic fever/i, "D70.1"],
    [/postpartum haemorrhage|postpartum hemorrhage|atonic uterus/i, "O72.0"],
    [/peritonsillar abscess|quinsy/i, "J36"],
    [/delirium/i, "F05"],
    [/post-operative ileus|ileus after/i, "K91.89"],
    [/peritoneal dialysis|dialysis complication|peritonitis.*dialysis/i, "T82.89"],
    [/urinary tract infection|\buti\b/i, "N39.0"],
    [/peptic ulcer|forrest|ugib|hematemesis|melena/i, "K25.9"],
    [/nstemi|non-st elevation/i, "I21.4"],
    [/pre-eclampsia|preeclampsia/i, "O14.9"],
    [/subdural haemat|subdural hemat|traumatic subdural/i, "S06.5X0A"],
    [/thyrotoxicosis|thyroid storm/i, "E05.90"],
    [/open tibia|tibial fracture.*open/i, "S82.201A"],
    [/glomerulonephritis|post-streptococcal/i, "N05.9"],
    [/thrombocytopenic purpura|\bitp\b/i, "D69.3"],
    [/invasive ductal|ductal carcinoma/i, "C50.911"],
    [/critical limb ischaemia|critical limb ischemia|fontaine stage/i, "I70.23"],
    [/stevens-johnson|\bsjs\b/i, "L51.1"],
  ];
  for (const [re, code] of rules) {
    if (re.test(t)) return code;
  }
  return "R69";
}

/** Coded problem list: explicit `problemList` on chart, else inferred from `diagnoses`. */
export function getProblemList(p: EhrPatient): EhrProblemRow[] {
  if (p.problemList?.length) return p.problemList;
  return p.diagnoses.map((description) => ({
    icd10: inferIcd10ForDiagnosis(description),
    description,
  }));
}

export function formatProblemDxLine(row: EhrProblemRow): string {
  return `${row.icd10} — ${row.description}`;
}

export function problemListClinicalString(p: EhrPatient): string {
  return getProblemList(p).map(formatProblemDxLine).join("; ");
}
