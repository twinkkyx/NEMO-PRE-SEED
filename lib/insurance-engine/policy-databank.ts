import { getPolicyBankOverrideRaw } from "@/lib/mock-data-runtime-overrides";
import type { InsurerKey } from "@/lib/insurance-engine/types";
import {
  HDFC_ERGO_OFFICIAL_REFERENCES,
  STAR_HEALTH_OFFICIAL_REFERENCES,
  type PolicyOfficialReference,
} from "@/lib/insurance-engine/insurer-public-references";
import {
  chartEvidenceGapsForRow,
  chartEvidenceScoreForRow,
} from "@/lib/insurance-engine/threshold-chart-evidence";
import { HDFC_EXTENDED_THRESHOLDS, STAR_EXTENDED_THRESHOLDS } from "@/lib/insurance-engine/extended-thresholds";
import { HDFC_PRIOR_AUTH_THRESHOLD_ROWS, STAR_PRIOR_AUTH_THRESHOLD_ROWS } from "@/lib/insurance-engine/prior-auth-threshold-rows";
import {
  VOLUME_HDFC_BOOKLETS,
  VOLUME_HDFC_THRESHOLDS,
  VOLUME_STAR_BOOKLETS,
  VOLUME_STAR_THRESHOLDS,
} from "@/lib/insurance-engine/policy-databank-volume";
import type { PolicyThresholdRow } from "@/lib/insurance-engine/policy-row-types";
import type { PrototypeInsurer } from "@/lib/mock-ehr/merge-pa-form";
import type { EhrPatient } from "@/lib/mock-ehr/types";

export type { PolicyChartSignal, PolicyThresholdRow } from "@/lib/insurance-engine/policy-row-types";

/** Prototype ships full policy banks only for Star + HDFC; other keys fall back to Star for evaluation. */
export function toPrototypeInsurer(insurer: InsurerKey): PrototypeInsurer {
  return insurer === "HDFC Ergo" ? "HDFC Ergo" : "Star Health";
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Match policy-bank hints against encounter text. Long hints use substring search;
 * short hints (≤4 chars) must appear as standalone tokens so “chole” does not fire on “cholesterol”.
 */
export function hintMatchesContext(hint: string, ctxLower: string): boolean {
  const h = hint.toLowerCase().trim();
  if (!h) return false;
  if (h.length >= 5) return ctxLower.includes(h);
  const re = new RegExp(`(^|[^a-z0-9])${escapeRegExp(h)}([^a-z0-9]|$)`, "i");
  return re.test(ctxLower);
}

export type PolicyDatabankEntry = {
  insurer: PrototypeInsurer;
  rulesetId: string;
  shortTitle: string;
  /** Readable “documents” in the databank UI */
  policyBooklets: { title: string; body: string }[];
  /** Curated links to insurer-owned pages (summaries only; no full policy reproduction). */
  officialReferences?: PolicyOfficialReference[];
  /** Rows NeMo compiles against the selected chart */
  thresholds: PolicyThresholdRow[];
};

export const STAR_HEALTH_POLICY_BANK: PolicyDatabankEntry = {
  insurer: "Star Health",
  rulesetId: "SH-PA-CORE-2026.3",
  shortTitle: "Star Health — cashless PA core pack",
  policyBooklets: [
    {
      title: "Family Optima — surgical benefit rider",
      body: "Inpatient surgical procedures listed in Schedule IV require pre-authorisation. Room rent, ICU, OT and professional fees are subject to sum-insured proportional rules. Co-pay and sub-limits in rider Annexure B apply unless overridden by corporate endorsement.",
    },
    {
      title: "PA annexure — documentation matrix",
      body: "Mandatory: government photo ID, insurer e-card, treating consultant certificate, investigation reports within recency windows, and cost estimate with break-up. Specialist sign-off is required for all class-B surgical procedures including laparoscopic cholecystectomy and inguinal hernia repair.",
    },
    {
      title: "Investigation recency — surgical admissions",
      body: "Imaging that substantiates the primary surgical indication must be dated within fifteen (15) days of the cashless request anchor date unless clinical exception is documented. Baseline laboratory panels should be collected within seven (7) days of the admission date on the PA form.",
    },
    {
      title: "Cardiac surgery pathway",
      body: "CABG and valve procedures require diagnostic angiography within ninety (90) days, anaesthesia fitness, and concurrence notes from cardiology and cardiothoracic surgery on file before desk submission.",
    },
    {
      title: "Public cashless / claims themes (paraphrase, not full policy text)",
      body: "Star’s public claims and cashless pages emphasise using network hospitals, keeping member identifiers aligned, and having ID, e-card, and clinical documents ready when requesting cashless support. Always confirm wording on starhealth.in before production use.",
    },
    {
      title: "ICU / high-dependency extensions",
      body: "When length of stay or level of care changes after initial authorisation, the desk expects a short amendment narrative: new clinical trigger, time-stamped vitals or scores, consultant rationale, and updated estimate lines where tariffs apply.",
    },
    {
      title: "Co-morbidity and coding alignment",
      body: "Secondary diagnoses affecting risk (diabetes, CKD, anticoagulation) should appear consistently on the PA form, discharge draft, and problem list so automated cross-checks do not flag phantom mismatches.",
    },
    {
      title: "Implants, consumables, and non-payable items",
      body: "High-cost implants and branded consumables often need explicit schedule mapping and patient counselling documentation before final sanction; generic substitution rules in the rider may apply unless corporate buy-up is on file.",
    },
    {
      title: "Behavioural health & special populations (stub)",
      body: "For geriatric delirium, obstetric emergencies, and febrile neutropenia, the packet should emphasise objective severity measures and consultant-led plans rather than nursing shorthand alone.",
    },
    ...VOLUME_STAR_BOOKLETS,
  ],
  officialReferences: STAR_HEALTH_OFFICIAL_REFERENCES,
  thresholds: [
    {
      clauseRef: "SH-PA-§4.1",
      ruleText: "The policy number on the card should be the same one we already have for this patient.",
    },
    {
      clauseRef: "SH-ID-REG",
      ruleText: "The patient name and hospital ID typed on the PA should match registration on the chart.",
    },
    {
      clauseRef: "SH-SURG-IMG-15",
      ruleText: "For the surgeries we flag, ultrasound or CT should be fresh — within about two weeks of when you’re asking for approval.",
      diagnosisHint: [
        "gallstone",
        "cholecyst",
        "cholelith",
        "appendicit",
        "biliary colic",
        "inguinal hernia",
        "umbilical hernia",
      ],
      procedureHint: ["cholecystectomy", "appendectomy", "herniorrhaphy", "laparoscopic", "laparotomy", "cabg"],
    },
    {
      clauseRef: "SH-LAB-ADM-7",
      ruleText: "Baseline bloods should sit close to the admission date — think within a week, not last month.",
      diagnosisHint: [
        "gallstone",
        "cholecyst",
        "cholelith",
        "appendicit",
        "biliary colic",
        "inguinal hernia",
        "umbilical hernia",
      ],
      procedureHint: ["cholecystectomy", "appendectomy", "herniorrhaphy", "laparoscopic", "laparotomy", "cabg"],
    },
    {
      clauseRef: "SH-SURG-SIGN",
      ruleText: "For bigger elective operations we expect a signed surgical opinion on file, not just a verbal plan.",
      diagnosisHint: [
        "gallstone",
        "cholecyst",
        "cholelith",
        "biliary colic",
        "appendicit",
        "inguinal hernia",
        "umbilical hernia",
      ],
      procedureHint: ["cholecystectomy", "appendectomy", "herniorrhaphy", "laparoscopic", "laparotomy", "cabg"],
    },
    {
      clauseRef: "SH-CV-ANG-90",
      ruleText: "Before bypass surgery we want a cath report that still feels current — inside the last three months.",
      diagnosisHint: ["cabg", "coronary artery", "triple vessel", "ischemic heart", "bypass graft"],
      procedureHint: ["cabg", "bypass graft", "coronary artery bypass"],
    },
    {
      clauseRef: "SH-CV-FIT",
      ruleText: "For bypass we also expect anaesthesia to have signed off when the pathway is cardiac.",
      diagnosisHint: ["cabg", "coronary artery", "triple vessel", "ischemic heart", "bypass graft"],
      procedureHint: ["cabg", "bypass graft", "coronary artery bypass"],
    },
    {
      clauseRef: "SH-CONS-4W",
      ruleText: "If it’s elective gallbladder surgery, the chart should show at least a month of trying gentler care first.",
      diagnosisHint: ["gallstone", "cholecyst", "cholelith", "biliary colic", "symptomatic gall"],
    },
    {
      clauseRef: "SH-KYC",
      ruleText: "Photo ID and the insurance card both need to be in the packet where the reviewer can find them.",
    },
    {
      clauseRef: "SH-NARR-MIN",
      ruleText: "The free-text reason for approval should read like a short paragraph, not a single heading line.",
    },
    ...STAR_PRIOR_AUTH_THRESHOLD_ROWS,
    ...STAR_EXTENDED_THRESHOLDS,
    ...VOLUME_STAR_THRESHOLDS,
  ],
};

export const HDFC_ERGO_POLICY_BANK: PolicyDatabankEntry = {
  insurer: "HDFC Ergo",
  rulesetId: "HDFC-PA-IPD-2026.2",
  shortTitle: "HDFC Ergo — Optima Restore IPD PA",
  policyBooklets: [
    {
      title: "Policy schedule — inpatient surgical care",
      body: "Cashless benefit is available at network hospitals only. Procedure descriptors on the PA must map to the insurer procedure schedule; informal wording is resolved via synonym table v3. Room category selection drives proportional deduction if above entitlement.",
    },
    {
      title: "Medical necessity template",
      body:
        "A one-line “why we need approval” is not enough. The story should read as one connected case: what gentler or at-home / clinic treatment was tried first and why it did not fix the problem; what recent blood tests, scans, or other reports show about the illness now; and why staying in hospital or doing the planned procedure is the right next step. A list of symptoms alone, with no failed first-line care and no test picture, is usually sent back by the insurer.",
    },
    {
      title: "Network & endorsement stub",
      body: "Hospital must match network master for plan variant. Lapsed endorsement or card mismatch blocks eligibility ping even when clinical data are complete.",
    },
    {
      title: "Emergency vs elective",
      body: "Emergency admissions require timestamped ER notes and urgency statement. Elective admissions require planned procedure string and consultant plan date aligned to admission.",
    },
    {
      title: "Public claim-registration themes (paraphrase)",
      body: "HDFC Ergo’s public claim pages describe registering hospitalisation claims, typical investigation and discharge paperwork, and timing expectations for planned vs emergency care. Always verify the live PDF and web copy on hdfcergo.com.",
    },
    {
      title: "Authorisation amendment & final bill bridge",
      body: "Material changes in procedure line, implant tier, or LOS beyond the sanctioned envelope should be pre-notified with a delta estimate; final bill reconciliation references the same clause IDs as the initial PA where possible.",
    },
    {
      title: "Non-medical expense exclusions (conceptual)",
      body: "Attendant meals, convenience items, and non-clinical charges are typically carved out; the PA narrative should not bundle them into package room rent lines that would distort proportional deductions.",
    },
    {
      title: "Corporate floater & endorsement hygiene",
      body: "For floater or corporate plans, employee ID, relationship to proposer, and endorsement effective dates must match the card snapshot; HR letters are accepted only when they mirror insurer master data.",
    },
    {
      title: "Diagnostics-only and packaged procedure riders",
      body: "When a plan bundles diagnostics or day-care scopes, the desk checks that the admission type (true IPD vs observation) matches the rider; mismatched admission class is a frequent rework reason in prototype playbacks.",
    },
    ...VOLUME_HDFC_BOOKLETS,
  ],
  officialReferences: HDFC_ERGO_OFFICIAL_REFERENCES,
  thresholds: [
    {
      clauseRef: "HDFC-ID-LINK",
      ruleText: "Who the member is on the card should line up with who we think is on the bed — IDs and demographics matched.",
    },
    {
      clauseRef: "HDFC-NEC-TXT",
      ruleText:
        "The medical-necessity story must be diagnosis-specific: exact disease pathway, objective findings supporting severity, and why this planned intervention is required now. For tumor pathways, include lesion site/stage and linked histopathology or cytology findings.",
    },
    {
      clauseRef: "HDFC-PROC-MAP",
      ruleText: "The planned procedure should be written plainly enough that someone can match it to a covered line on the schedule.",
    },
    {
      clauseRef: "HDFC-NET",
      ruleText: "For cashless, the hospital should sit on the insurer’s network list for this plan (in the demo, City General is treated as in-network).",
    },
    {
      clauseRef: "HDFC-ATTACH-CORE",
      ruleText: "Core paperwork: ID, investigations, and when it’s surgical a consultant letter that backs the plan.",
    },
    ...HDFC_PRIOR_AUTH_THRESHOLD_ROWS,
    ...HDFC_EXTENDED_THRESHOLDS,
    ...VOLUME_HDFC_THRESHOLDS,
  ],
};

export function getPolicyBank(insurer: PrototypeInsurer): PolicyDatabankEntry {
  const raw = getPolicyBankOverrideRaw(insurer);
  if (raw && typeof raw === "object" && raw !== null) {
    const o = raw as Record<string, unknown>;
    if (
      o.insurer === insurer &&
      typeof o.rulesetId === "string" &&
      Array.isArray(o.policyBooklets) &&
      Array.isArray(o.thresholds)
    ) {
      return raw as PolicyDatabankEntry;
    }
  }
  return insurer === "HDFC Ergo" ? HDFC_ERGO_POLICY_BANK : STAR_HEALTH_POLICY_BANK;
}

function bookletRelevanceScore(pb: { title: string; body: string }, ctx: string): number {
  if (!ctx.trim()) return 0;
  const text = `${pb.title} ${pb.body}`.toLowerCase();
  const tokens = ctx
    .toLowerCase()
    .split(/[^a-z0-9]+/g)
    .filter((t) => t.length > 2);
  const uniq = [...new Set(tokens)];
  return uniq.reduce((s, t) => (text.includes(t) ? s + 1 : s), 0);
}

/** Lines for “Reading insurer policy data” — booklet order shifts with diagnosis + procedure (explicit bank, e.g. after API fetch). */
export function policyReadingLinesFromBankEntry(
  bank: PolicyDatabankEntry,
  insurer: PrototypeInsurer,
  diagnosis: string,
  procedure: string,
): string[] {
  const b = bank;
  const ctx = `${diagnosis} ${procedure}`.trim();
  const sorted = [...b.policyBooklets].sort(
    (a, c) => bookletRelevanceScore(c, ctx) - bookletRelevanceScore(a, ctx),
  );
  return [
    `Single-insurer scope: only ${insurer} policy bank loaded for this run — no parallel fetch of other carriers' booklets.`,
    `Databank walk: ${b.shortTitle} (${b.rulesetId}) — ranked for patient context: diagnosis "${diagnosis}" + planned procedure "${procedure}"`,
    ...sorted.map((p) => {
      const score = bookletRelevanceScore(p, ctx);
      return score > 0 ? `→ ${p.title} (encounter-relevant)` : `→ ${p.title}`;
    }),
    "Cross-linking ranked clauses to this patient’s diagnosis, procedure, and chart facts…",
  ];
}

/** Lines for “Reading insurer policy data” — uses live mock databank overrides from {@link getPolicyBank}. */
export function policyReadingLinesFromBank(
  insurer: PrototypeInsurer,
  diagnosis: string,
  procedure: string,
): string[] {
  return policyReadingLinesFromBankEntry(getPolicyBank(insurer), insurer, diagnosis, procedure);
}

function icdPrefixMatchesChart(prefixes: string[], chartIcds: string[]): boolean {
  if (!prefixes.length) return true;
  const norm = chartIcds.map((c) => c.toUpperCase().replace(/\s/g, ""));
  return prefixes.some((p) => {
    const pf = p.toUpperCase().replace(/\s/g, "");
    return norm.some((code) => code.startsWith(pf));
  });
}

/** Binds when encounter text and/or ICD problem-list prefixes match the row. */
function ctxMatchesRow(row: PolicyThresholdRow, ctxLower: string, chartIcdUpper: string[]): boolean {
  const hasTextHints = !!(row.diagnosisHint?.length || row.procedureHint?.length);
  const hasIcdHints = !!row.icd10PrefixHint?.length;
  const icdOk = icdPrefixMatchesChart(row.icd10PrefixHint ?? [], chartIcdUpper);

  if (!hasTextHints && !hasIcdHints) return true;
  if (!hasTextHints) return icdOk;

  const dh = row.diagnosisHint;
  const ph = row.procedureHint;
  const di = dh?.some((h) => hintMatchesContext(h, ctxLower)) ?? false;
  const pi = ph?.some((h) => hintMatchesContext(h, ctxLower)) ?? false;
  let textMatch = true;
  if (dh?.length && ph?.length) textMatch = di || pi;
  else if (dh?.length) textMatch = di;
  else if (ph?.length) textMatch = pi;

  if (hasIcdHints && hasTextHints) return textMatch && icdOk;
  if (hasTextHints && !hasIcdHints) return textMatch;
  return icdOk;
}

function selectBoundRowsFromList(
  rows: PolicyThresholdRow[],
  diagnosis: string,
  procedure: string,
  chartDiagnoses: string[],
  chartIcd10Codes: string[],
): PolicyThresholdRow[] {
  const chartDx = chartDiagnoses.join(" ");
  const ctxLower = `${diagnosis} ${procedure} ${chartDx}`.trim().toLowerCase();
  const icds = chartIcd10Codes.map((c) => c.toUpperCase());
  return rows.filter((row) => ctxMatchesRow(row, ctxLower, icds));
}

/** Rows the same “BIND” pass uses — diagnosis + procedure + chart problems + ICD codes. */
export function selectBoundThresholdRows(
  bank: PolicyDatabankEntry,
  diagnosis: string,
  procedure: string,
  chartDiagnoses: string[] = [],
  chartIcd10Codes: string[] = [],
): PolicyThresholdRow[] {
  return selectBoundRowsFromList(bank.thresholds, diagnosis, procedure, chartDiagnoses, chartIcd10Codes);
}

const PRIOR_AUTH_TAG = "prior_auth";

/** PA-desk subset: same binding rules, only rows tagged `prior_auth`. */
export function selectBoundPriorAuthRows(
  bank: PolicyDatabankEntry,
  diagnosis: string,
  procedure: string,
  chartDiagnoses: string[] = [],
  chartIcd10Codes: string[] = [],
): PolicyThresholdRow[] {
  const paRows = bank.thresholds.filter((r) => r.tags?.includes(PRIOR_AUTH_TAG));
  return selectBoundRowsFromList(paRows, diagnosis, procedure, chartDiagnoses, chartIcd10Codes);
}

/**
 * NeMo “PA desk” compile pass: insurer public themes + chart evidence on tagged rows only.
 * Does not fetch live websites — uses curated rows and {@link CompilingChartFacts}.
 */
export function compilingPriorAuthLinesFromBankEntry(
  bank: PolicyDatabankEntry,
  insurer: PrototypeInsurer,
  diagnosis: string,
  procedure: string,
  chartFacts: CompilingChartFacts,
): string[] {
  const asOf = chartFacts.asOfDate ?? new Date().toISOString().slice(0, 10);
  const chartDx = chartFacts.chartDiagnoses ?? [];
  const chartIcd = chartFacts.chartIcd10Codes ?? [];
  const paAll = bank.thresholds.filter((r) => r.tags?.includes(PRIOR_AUTH_TAG));
  const bound = selectBoundPriorAuthRows(bank, diagnosis, procedure, chartDx, chartIcd);
  const ehrForWeigh = chartFacts.ehr ?? undefined;
  const sortedBound = ehrForWeigh
    ? [...bound].sort(
        (a, b) =>
          (b.weight ?? 1) * chartEvidenceScoreForRow(b, ehrForWeigh, asOf) -
          (a.weight ?? 1) * chartEvidenceScoreForRow(a, ehrForWeigh, asOf),
      )
    : bound;
  const weighLines =
    ehrForWeigh && sortedBound.length
      ? sortedBound.map((r) => {
          const ev = chartEvidenceScoreForRow(r, ehrForWeigh, asOf);
          const w = r.weight ?? 1;
          const gaps = chartEvidenceGapsForRow(r, ehrForWeigh, asOf);
          return `PA-WEIGH ${r.clauseRef} — chart-evidence=${ev.toFixed(2)} weight=${w}${
            gaps.length ? ` missing=${gaps.join("+")}` : ""
          }${r.sourceUrl ? ` ref=${r.sourceUrl}` : ""}`;
        })
      : sortedBound.map((r) => `PA-WEIGH ${r.clauseRef} — (no structured chart; evidence scoring skipped)`);
  return [
    `Prior-authorisation desk pack (${insurer}) — ${sortedBound.length} of ${paAll.length} PA-tagged rows bind to diagnosis + procedure + chart text + ICD context.`,
    `Official reference index: ${bank.officialReferences?.length ?? 0} curated public URLs on file for this insurer (breadth).`,
    ...sortedBound.map((r) => `PA-BIND ${r.clauseRef} — ${r.ruleText}${r.sourceUrl ? ` [${r.sourceUrl}]` : ""}`),
    ...weighLines,
    "PA serialisation: ordered checklist merged with clinical threshold pass for eligibility desk…",
  ];
}

export type CompilingChartFacts = {
  docCount: number;
  labCount: number;
  admissionDate: string;
  patientName?: string;
  age?: number;
  uhid?: string;
  chartDiagnoses?: string[];
  chartIcd10Codes?: string[];
  /** Anchor date for imaging recency scoring (ISO yyyy-mm-dd). */
  asOfDate?: string;
  /** Full chart when available so NeMo can emit WEIGH lines against structured signals. */
  ehr?: EhrPatient | null;
};

/** Dynamic lines for “Compiling insurer thresholds” — explicit policy bank (e.g. server-fetched). */
export function compilingLinesFromBankEntry(
  bank: PolicyDatabankEntry,
  insurer: PrototypeInsurer,
  diagnosis: string,
  procedure: string,
  chartFacts: CompilingChartFacts,
): string[] {
  const b = bank;
  const asOf = chartFacts.asOfDate ?? new Date().toISOString().slice(0, 10);
  const bound = selectBoundThresholdRows(
    bank,
    diagnosis,
    procedure,
    chartFacts.chartDiagnoses ?? [],
    chartFacts.chartIcd10Codes ?? [],
  );
  const encounter =
    chartFacts.patientName && chartFacts.uhid
      ? [
          `Encounter: ${chartFacts.patientName}${
            chartFacts.age != null ? ` (${chartFacts.age}y)` : ""
          } · ${chartFacts.uhid} · active insurer ${insurer} only`,
        ]
      : [`Encounter: form-only or unknown chart · active insurer ${insurer} only`];
  const ehrForWeigh = chartFacts.ehr ?? undefined;
  const weighLines = ehrForWeigh
    ? bound.map((r) => {
        const ev = chartEvidenceScoreForRow(r, ehrForWeigh, asOf);
        const w = r.weight ?? 1;
        const gaps = chartEvidenceGapsForRow(r, ehrForWeigh, asOf);
        return `WEIGH ${r.clauseRef} — chart-evidence=${ev.toFixed(2)} weight=${w}${
          gaps.length ? ` missing=${gaps.join("+")}` : ""
        }`;
      })
    : [];
  return [
    `Threshold compile scoped to ${insurer} ruleset ${b.rulesetId} — other insurers' tables not evaluated.`,
    ...encounter,
    `Compiling: ${bound.length} of ${b.thresholds.length} rows from ${b.rulesetId} bind to this patient + diagnosis + procedure + ICD context`,
    `Chart facts: ${chartFacts.docCount} documents, ${chartFacts.labCount} lab rows, admission ${chartFacts.admissionDate}`,
    ...(chartFacts.chartIcd10Codes?.length
      ? [`ICD-10 on chart: ${chartFacts.chartIcd10Codes.join(", ")}`]
      : []),
    ...bound.map((r) => `BIND ${r.clauseRef} — ${r.ruleText}`),
    ...weighLines,
    "Serialising ordered checklist for eligibility cross-check pass…",
  ];
}

/** Compiling lines using {@link getPolicyBank} (client or server in-process). */
export function compilingLinesFromBank(
  insurer: PrototypeInsurer,
  diagnosis: string,
  procedure: string,
  chartFacts: CompilingChartFacts,
): string[] {
  return compilingLinesFromBankEntry(getPolicyBank(insurer), insurer, diagnosis, procedure, chartFacts);
}
