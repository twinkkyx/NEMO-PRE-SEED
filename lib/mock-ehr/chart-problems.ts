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
