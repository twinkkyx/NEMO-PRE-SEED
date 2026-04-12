import { getPolicyBankOverrideRaw } from "@/lib/mock-data-runtime-overrides";
import type { InsurerKey } from "@/lib/insurance-engine/types";
import type { PrototypeInsurer } from "@/lib/mock-ehr/merge-pa-form";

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

export type PolicyThresholdRow = {
  clauseRef: string;
  ruleText: string;
  /** If set, row is emphasised when context matches */
  diagnosisHint?: string[];
  procedureHint?: string[];
};

export type PolicyDatabankEntry = {
  insurer: PrototypeInsurer;
  rulesetId: string;
  shortTitle: string;
  /** Readable “documents” in the databank UI */
  policyBooklets: { title: string; body: string }[];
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
  ],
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
  ],
  thresholds: [
    {
      clauseRef: "HDFC-ID-LINK",
      ruleText: "Who the member is on the card should line up with who we think is on the bed — IDs and demographics matched.",
    },
    {
      clauseRef: "HDFC-NEC-TXT",
      ruleText:
        "The written story should say what gentler care didn’t fix, what labs or scans back up the diagnosis now, and why hospital or procedural care is the right next step — not a one-line symptom list.",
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

function ctxMatches(row: PolicyThresholdRow, ctx: string): boolean {
  const ctxLower = ctx.toLowerCase();
  const dh = row.diagnosisHint;
  const ph = row.procedureHint;
  if (!dh?.length && !ph?.length) return true;
  const di = dh?.some((h) => hintMatchesContext(h, ctxLower)) ?? false;
  const pi = ph?.some((h) => hintMatchesContext(h, ctxLower)) ?? false;
  if (dh?.length && ph?.length) return di || pi;
  if (dh?.length) return di;
  if (ph?.length) return pi;
  return true;
}

/** Rows the same “BIND” pass uses — diagnosis + procedure + chart-coded problems. */
export function selectBoundThresholdRows(
  bank: PolicyDatabankEntry,
  diagnosis: string,
  procedure: string,
  chartDiagnoses: string[] = [],
): PolicyThresholdRow[] {
  const chartDx = chartDiagnoses.join(" ");
  const ctx = `${diagnosis} ${procedure} ${chartDx}`.trim();
  return bank.thresholds.filter((row) => ctxMatches(row, ctx));
}

export type CompilingChartFacts = {
  docCount: number;
  labCount: number;
  admissionDate: string;
  patientName?: string;
  age?: number;
  uhid?: string;
  chartDiagnoses?: string[];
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
  const bound = selectBoundThresholdRows(bank, diagnosis, procedure, chartFacts.chartDiagnoses ?? []);
  const encounter =
    chartFacts.patientName && chartFacts.uhid
      ? [
          `Encounter: ${chartFacts.patientName}${
            chartFacts.age != null ? ` (${chartFacts.age}y)` : ""
          } · ${chartFacts.uhid} · active insurer ${insurer} only`,
        ]
      : [`Encounter: form-only or unknown chart · active insurer ${insurer} only`];
  return [
    `Threshold compile scoped to ${insurer} ruleset ${b.rulesetId} — other insurers' tables not evaluated.`,
    ...encounter,
    `Compiling: ${bound.length} of ${b.thresholds.length} rows from ${b.rulesetId} bind to this patient + diagnosis + procedure context`,
    `Chart facts: ${chartFacts.docCount} documents, ${chartFacts.labCount} lab rows, admission ${chartFacts.admissionDate}`,
    ...bound.map((r) => `BIND ${r.clauseRef} — ${r.ruleText}`),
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
