function includesAny(hay: string, needles: string[]): boolean {
  const h = hay.toLowerCase();
  return needles.some((n) => h.includes(n.toLowerCase()));
}

const HDFC_NEC_ESCALATION = ["admission", "surgery", "procedure", "pain", "inpatient"] as const;
const HDFC_NEC_CONSERVATIVE = [
  "conservative",
  "outpatient",
  "medical management",
  "failed",
  "failure",
  "refractory",
  "inadequate",
  "non-operative",
  "nonoperative",
  "despite",
  "trial",
  "oral",
  "watchful",
  "persistent",
] as const;
/** Avoid single "lab" (matches unrelated substrings); "labs" / "laboratory" / phrases cover real charts. */
const HDFC_NEC_DIAGNOSTICS = [
  "labs",
  "laboratory",
  "investigation",
  "imaging",
  "ultrasound",
  "sonograph",
  "radiology",
  "pathology",
  "cbc",
  "ct ",
  " mri",
  "usg",
  "report",
  "documented",
  "finding",
  "confirm",
  "diagnos",
] as const;

/** HDFC mock desk: free text must show escalation, failed/insufficient conservative care, and diagnostic anchor, not a one-line reason alone. */
export function analyzeHdfcMedicalNecessityNarrative(reasonForPa: string): {
  pass: boolean;
  lengthOk: boolean;
  escalation: boolean;
  conservativeCourse: boolean;
  diagnostics: boolean;
} {
  const r = reasonForPa.toLowerCase();
  const lengthOk = r.length > 40;
  const escalation = includesAny(r, [...HDFC_NEC_ESCALATION]);
  const conservativeCourse = includesAny(r, [...HDFC_NEC_CONSERVATIVE]);
  const diagnostics = includesAny(r, [...HDFC_NEC_DIAGNOSTICS]);
  const pass = lengthOk && escalation && conservativeCourse && diagnostics;
  return { pass, lengthOk, escalation, conservativeCourse, diagnostics };
}
