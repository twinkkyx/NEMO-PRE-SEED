import { getProblemList } from "@/lib/mock-ehr/chart-problems";
import type { EhrDocument, EhrPatient, EhrProblemRow } from "@/lib/mock-ehr/types";
import { parseEhrPatientJson } from "@/lib/mock-ehr/validate-patient-json";

/**
 * Human-readable mock chart for the studio. NeMo still consumes a normal {@link EhrPatient};
 * this format is parsed into that structure (documents / labs filled sensibly so extraction works).
 *
 * Rules:
 * - One field per line: `Label: value` (value can be empty for multiline blocks).
 * - Lines starting with `#` are comments.
 * - After `Clinical notes:` the rest of the file is free English; blank-line-separated paragraphs
 *   become chart documents NeMo reads in extraction.
 * - Dates use ISO `YYYY-MM-DD` (same as JSON samples).
 * - Insurer: use "Star Health" or "HDFC Ergo" (aliases like "star" / "hdfc" are accepted).
 * - Optional **ICD-10 problem list:** block (before clinical notes) with lines like `- K80.20 — Symptomatic gallstones`.
 */
export const EHR_PLAIN_CHART_TEMPLATE = `# NeMo mock chart — plain English (parsed into structured EHR)
Patient name: Sample Patient
UHID: UHID-DEMO-0001
MRN: MRN-DEMO-0001
Age: 48
Sex: Female
Ward: General surgery — Ward B
Admission date: 2026-04-09

Insurer on file: Star Health
Policy number: STAR-DEMO-10001
Attending physician: Dr. NeMo Demo

Diagnoses:
- Symptomatic gallstones
- Controlled hypertension

Conservative weeks documented: 4

ICD-10 problem list:
- K80.20 — Symptomatic cholelithiasis
- I10 — Essential (primary) hypertension

Clinical notes:
The patient has recurrent right upper quadrant pain after fatty meals. Ultrasound showed gallbladder stones without common bile duct dilatation. She is planned for elective laparoscopic cholecystectomy once PA is cleared.

Pre-operative blood work is acceptable for day-care surgery. Cardiology clearance not required for this case.
`.trim();

type Fields = {
  name: string;
  uhid: string;
  mrn: string;
  age: number;
  sex: string;
  ward: string;
  admissionDate: string;
  insurerOnFile: string;
  policyNumberOnFile: string;
  attendingPhysician: string;
  diagnoses: string[];
  problemList?: EhrProblemRow[];
  conservativeWeeksDocumented: number;
  clinicalNotesBody: string;
};

function normKey(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function coerceInsurer(raw: string): string {
  const t = raw.trim().toLowerCase();
  if (t.includes("hdfc")) return "HDFC Ergo";
  return "Star Health";
}

function parseAge(raw: string): number | null {
  const m = raw.trim().match(/^(\d+)/);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) && n >= 0 && n <= 130 ? n : null;
}

function parseIsoDate(raw: string): string | null {
  const t = raw.trim();
  const iso = t.match(/^(\d{4}-\d{2}-\d{2})/);
  if (iso) return iso[1]!;
  return null;
}

function splitDiagnosisLine(rest: string): string[] {
  return rest
    .split(/[,;]|(?:\s+and\s+)/i)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Pull ICD-10 rows from plain text; removes that section so header parsing does not treat code lines as diagnoses. */
function extractIcdProblemListSection(raw: string): { stripped: string; rows: EhrProblemRow[] } {
  const re =
    /\n?\s*(?:ICD-10 problem list|Problem list \(ICD-10\))\s*:\s*([\s\S]*?)(?=\n\s*(?:Clinical notes|Chart notes|Clinical narrative)\s*:|$)/i;
  const m = raw.match(re);
  if (!m) return { stripped: raw, rows: [] };
  const body = m[1].trim();
  const rows: EhrProblemRow[] = [];
  for (const line of body.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const deBullet = trimmed.replace(/^\s*[-*•]\s*/, "");
    const parts = deBullet.match(/^([A-TV-Z][0-9]{2}\.[0-9A-Z]{0,4}|[A-TV-Z][0-9]{2})\s*[-–—]\s*(.+)$/i);
    if (parts) {
      rows.push({
        icd10: parts[1]!.toUpperCase().replace(/\.+$/, ""),
        description: parts[2]!.trim(),
      });
    }
  }
  return { stripped: raw.replace(re, "\n").replace(/\n{3,}/g, "\n\n").trim(), rows };
}

/** Map first line of a paragraph to a stable document kind for the mock EHR enum. */
function inferDocKind(text: string): EhrDocument["kind"] {
  const u = text.toLowerCase();
  if (u.includes("ultrasound") || u.includes(" usg") || u.endsWith("usg")) return "USG";
  if (u.includes("lab") || u.includes("cbc") || u.includes("creatinine") || u.includes("blood work"))
    return "LAB_PANEL";
  if (u.includes("echo") || u.includes("echocardiogram")) return "ECHO";
  if (u.includes("angio")) return "ANGIOGRAPHY";
  if (u.includes("ct ") || u.startsWith("ct")) return "CT";
  if (u.includes("mri")) return "MRI";
  if (u.includes("cardio")) return "CARDIOLOGY_NOTE";
  if (u.includes("discharge")) return "DISCHARGE_SUMMARY";
  if (u.includes("insurance") || u.includes("e-card") || u.includes("policy card")) return "INSURANCE_CARD";
  if (u.includes("id proof") || u.includes("aadhaar") || u.includes("passport")) return "ID_PROOF";
  if (u.includes("anaesthesia") || u.includes("anesthesia") || u.includes("fitness for surgery"))
    return "ANESTHESIA_FITNESS";
  if (u.includes("surgeon") || u.includes("surgical") || u.includes("operative") || u.includes("cholecystectomy"))
    return "SURGEON_NOTE";
  return "SURGEON_NOTE";
}

function clinicalParagraphsToDocuments(admissionDate: string, body: string): EhrDocument[] {
  const chunks = body
    .split(/\n{2,}/)
    .map((s) => s.trim())
    .filter(Boolean);
  return chunks.map((text, i) => {
    const firstLine = text.split("\n")[0]!.trim();
    const title =
      firstLine.length > 72 ? `${firstLine.slice(0, 69).trimEnd()}…` : firstLine || `Clinical note ${i + 1}`;
    return {
      id: `plain-doc-${i + 1}`,
      kind: inferDocKind(text),
      title,
      effectiveDate: admissionDate,
      summary: text,
    };
  });
}

function buildPatient(fields: Fields): EhrPatient {
  const admissionDate = fields.admissionDate;
  let documents = clinicalParagraphsToDocuments(admissionDate, fields.clinicalNotesBody);
  if (documents.length === 0) {
    const summary =
      fields.diagnoses.length > 0
        ? `Working problems: ${fields.diagnoses.join("; ")}. No free-text clinical block was provided.`
        : "Chart stub — add a Clinical notes section with normal English for NeMo to extract.";
    documents = [
      {
        id: "plain-doc-fallback",
        kind: "SURGEON_NOTE",
        title: "Chart summary",
        effectiveDate: admissionDate,
        summary,
      },
    ];
  }

  const labs =
    fields.clinicalNotesBody.toLowerCase().includes("lab") ||
    fields.clinicalNotesBody.toLowerCase().includes("blood")
      ? [
          {
            panel: "Chart-referenced labs (mock)",
            collectedAt: admissionDate,
            impression:
              fields.clinicalNotesBody.length > 200
                ? `${fields.clinicalNotesBody.slice(0, 200)}…`
                : fields.clinicalNotesBody,
          },
        ]
      : [];

  const specialistNotes =
    fields.diagnoses.length > 0
      ? [
          {
            specialty: "Treating service",
            dated: admissionDate,
            signed: true,
            headline: `Active problems include ${fields.diagnoses[0]}.`,
          },
        ]
      : [];

  return {
    mrn: fields.mrn,
    uhid: fields.uhid,
    name: fields.name,
    age: fields.age,
    sex: fields.sex,
    ward: fields.ward,
    admissionDate,
    diagnoses: fields.diagnoses,
    ...(fields.problemList?.length ? { problemList: fields.problemList } : {}),
    insurerOnFile: fields.insurerOnFile,
    policyNumberOnFile: fields.policyNumberOnFile,
    attendingPhysician: fields.attendingPhysician,
    documents,
    labs,
    specialistNotes,
    conservativeWeeksDocumented: fields.conservativeWeeksDocumented,
  };
}

/**
 * Parse studio plain-text chart into {@link EhrPatient}. Validates through the same JSON rules
 * as the JSON editor so overrides always satisfy NeMo expectations.
 */
export function parseEhrPlainChart(input: string): { ok: true; patient: EhrPatient } | { ok: false; error: string } {
  const normalized = input.replace(/\r\n/g, "\n");
  const { stripped, rows: icdRowsFromSection } = extractIcdProblemListSection(normalized);
  const lines = stripped.split("\n");

  const clinicalIdx = lines.findIndex((line) => {
    const k = normKey(line.split(":")[0] ?? "");
    return k === "clinical notes" || k === "chart notes" || k === "clinical narrative";
  });

  const headerLines = clinicalIdx === -1 ? lines : lines.slice(0, clinicalIdx);
  let clinicalBody = "";
  if (clinicalIdx !== -1) {
    const clinicalLine = lines[clinicalIdx]!;
    const cColon = clinicalLine.indexOf(":");
    const sameLine =
      cColon >= 0 ? clinicalLine.slice(cColon + 1).trim() : "";
    const rest = lines.slice(clinicalIdx + 1).join("\n").trim();
    clinicalBody = [sameLine, rest].filter(Boolean).join("\n\n").trim();
  }

  const f: {
    name?: string;
    uhid?: string;
    mrn?: string;
    age?: string;
    sex?: string;
    ward?: string;
    admissionDate?: string;
    insurer?: string;
    policy?: string;
    physician?: string;
    conservative?: string;
    diagnosesInline?: string;
  } = {};
  let diagnosesFromBullets: string[] | null = null;
  let afterDiagnosesKey = false;

  for (let i = 0; i < headerLines.length; i++) {
    const line = headerLines[i]!;
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      if (afterDiagnosesKey && trimmed === "") afterDiagnosesKey = false;
      continue;
    }
    const colon = trimmed.indexOf(":");
    if (colon === -1) {
      if (afterDiagnosesKey) {
        const bullet = trimmed.match(/^\s*[-*•]\s*(.+)$/);
        const numbered = trimmed.match(/^\s*\d+[.)]\s*(.+)$/);
        const piece = (bullet?.[1] ?? numbered?.[1])?.trim();
        if (piece) {
          diagnosesFromBullets = diagnosesFromBullets ?? [];
          diagnosesFromBullets.push(piece);
        }
      }
      continue;
    }
    const key = normKey(trimmed.slice(0, colon));
    const value = trimmed.slice(colon + 1).trim();

    if (key === "diagnoses") {
      afterDiagnosesKey = true;
      if (value) {
        f.diagnosesInline = value;
        afterDiagnosesKey = false;
      }
      continue;
    }

    afterDiagnosesKey = false;

    if (key === "patient name" || key === "name") f.name = value;
    else if (key === "uhid" || key === "hospital id" || key === "uhid / mrn") f.uhid = value;
    else if (key === "mrn" || key === "medical record number") f.mrn = value;
    else if (key === "age") f.age = value;
    else if (key === "sex" || key === "gender") f.sex = value;
    else if (key === "ward") f.ward = value;
    else if (key === "admission date" || key === "admission") f.admissionDate = value;
    else if (key === "insurer on file" || key === "insurer" || key === "insurance") f.insurer = value;
    else if (key === "policy number" || key === "policy" || key === "policy no") f.policy = value;
    else if (key === "attending physician" || key === "physician" || key === "treating doctor" || key === "doctor")
      f.physician = value;
    else if (key === "conservative weeks documented" || key === "conservative weeks" || key === "conservative therapy weeks")
      f.conservative = value;
  }

  const name = f.name?.trim();
  const uhid = f.uhid?.trim().toUpperCase();
  if (!name) return { ok: false, error: 'Missing "Patient name:" (or Name:).' };
  if (!uhid) return { ok: false, error: 'Missing "UHID:" (hospital identifier).' };

  const mrn = (f.mrn?.trim() || `GEN-${uhid.replace(/[^A-Z0-9-]/g, "-")}`).slice(0, 64);

  const age = f.age ? parseAge(f.age) : null;
  if (age == null) return { ok: false, error: 'Missing or invalid "Age:" (use a number, e.g. 48).' };

  const sex = f.sex?.trim() || "Not specified";
  const ward = f.ward?.trim() || "Inpatient";
  const admissionDate = f.admissionDate ? parseIsoDate(f.admissionDate) : null;
  if (!admissionDate) {
    return {
      ok: false,
      error: 'Missing or invalid "Admission date:" — use ISO form YYYY-MM-DD (e.g. 2026-04-09).',
    };
  }

  let diagnoses: string[] = [];
  if (f.diagnosesInline) diagnoses = splitDiagnosisLine(f.diagnosesInline);
  if (diagnosesFromBullets?.length) diagnoses = [...diagnoses, ...diagnosesFromBullets].filter(Boolean);
  let diagnosesFinal = diagnoses;
  let problemList: EhrProblemRow[] | undefined;
  if (icdRowsFromSection.length) {
    problemList = icdRowsFromSection;
    diagnosesFinal = icdRowsFromSection.map((r) => r.description);
  }

  if (diagnosesFinal.length === 0) {
    return {
      ok: false,
      error:
        'Missing diagnoses: use "Diagnoses: …", bullet lines under "Diagnoses:", and/or an "ICD-10 problem list:" block with coded rows.',
    };
  }

  const insurerRaw = f.insurer?.trim();
  if (!insurerRaw) return { ok: false, error: 'Missing "Insurer on file:" (Star Health or HDFC Ergo).' };
  const insurerOnFile = coerceInsurer(insurerRaw);

  const policyNumberOnFile = f.policy?.trim() || "POLICY-TBD";
  const attendingPhysician = f.physician?.trim() || "Attending (not specified)";

  let conservativeWeeksDocumented = 0;
  if (f.conservative) {
    const c = parseAge(f.conservative);
    if (c != null) conservativeWeeksDocumented = c;
  }

  const fields: Fields = {
    name,
    uhid,
    mrn,
    age,
    sex,
    ward,
    admissionDate,
    insurerOnFile,
    policyNumberOnFile,
    attendingPhysician,
    diagnoses: diagnosesFinal,
    ...(problemList?.length ? { problemList } : {}),
    conservativeWeeksDocumented,
    clinicalNotesBody: clinicalBody,
  };

  const patient = buildPatient(fields);
  const check = parseEhrPatientJson(patient);
  if (!check.ok) return { ok: false, error: check.error };
  return { ok: true, patient: check.patient };
}

/** Round-trip a structured patient into the plain format for editing. */
export function ehrPatientToPlainChart(p: EhrPatient): string {
  const dx =
    p.diagnoses.length === 1
      ? `Diagnoses: ${p.diagnoses[0]}`
      : ["Diagnoses:", ...p.diagnoses.map((d) => `- ${d}`)].join("\n");

  const header = [
    `# NeMo mock chart — plain English`,
    `Patient name: ${p.name}`,
    `UHID: ${p.uhid}`,
    `MRN: ${p.mrn}`,
    `Age: ${p.age}`,
    `Sex: ${p.sex}`,
    `Ward: ${p.ward}`,
    `Admission date: ${p.admissionDate}`,
    ``,
    `Insurer on file: ${p.insurerOnFile}`,
    `Policy number: ${p.policyNumberOnFile}`,
    `Attending physician: ${p.attendingPhysician}`,
    ``,
    dx,
    ``,
    ...(p.allergies?.length ? [`Allergies: ${p.allergies.join("; ")}`, ``] : []),
    ...(p.pastMedicalHistory?.length
      ? [`Past medical history:`, ...p.pastMedicalHistory.map((h) => `- ${h}`), ``]
      : []),
    ...(p.encounterSummary ? [`Encounter summary: ${p.encounterSummary}`, ``] : []),
    ...(p.heightCm != null && p.weightKg != null
      ? [`Anthropometrics: ${p.heightCm} cm · ${p.weightKg} kg · BMI ${(p.weightKg / Math.pow(p.heightCm / 100, 2)).toFixed(1)}`, ``]
      : []),
    ...(p.bloodGroup ? [`Blood group: ${p.bloodGroup}`, ``] : []),
    ...(p.languagePreferred ? [`Preferred language: ${p.languagePreferred}`, ``] : []),
    ...(p.codeStatus ? [`Code status: ${p.codeStatus}`, ``] : []),
    ...(p.patientClass ? [`Patient class: ${p.patientClass}`, ``] : []),
    ...(p.primaryCarePhysician ? [`Primary care physician: ${p.primaryCarePhysician}`, ``] : []),
    ...(p.careTeam?.length
      ? ["Care team:", ...p.careTeam.map((m) => `- ${m.role}: ${m.name}${m.since ? ` (since ${m.since})` : ""}`), ``]
      : []),
    ...(p.familyHistory?.length ? ["Family history:", ...p.familyHistory.map((f) => `- ${f}`), ``] : []),
    ...(p.socialHistory ? [`Social history: ${p.socialHistory}`, ``] : []),
    ...(p.immunizations?.length ? ["Immunizations:", ...p.immunizations.map((x) => `- ${x}`), ``] : []),
    `Conservative weeks documented: ${p.conservativeWeeksDocumented}`,
    ``,
    `ICD-10 problem list:`,
    ...getProblemList(p).map((r) => `- ${r.icd10} — ${r.description}`),
    ``,
    `Clinical notes:`,
    ``,
  ].join("\n");

  const fromDocs = p.documents
    .map((d) => (d.summary?.trim() ? d.summary.trim() : `${d.title} (${d.kind}, ${d.effectiveDate})`))
    .filter(Boolean);

  const body = fromDocs.length > 0 ? fromDocs.join("\n\n") : "(Add paragraphs here — NeMo reads them as chart documents.)";
  return `${header}${body}`;
}
