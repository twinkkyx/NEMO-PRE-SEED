import type { PolicyOfficialReference } from "@/lib/insurance-engine/insurer-public-references";
import type { PolicyChartSignal, PolicyThresholdRow } from "@/lib/insurance-engine/policy-row-types";
import type { PrototypeInsurer } from "@/lib/mock-ehr/merge-pa-form";

const VALID_CHART_SIGNALS = new Set<PolicyChartSignal>([
  "id_proof",
  "insurance_card",
  "labs_near_admission",
  "imaging_recency_15d",
  "signed_surgery_note",
  "signed_cardiology_note",
  "angiography_recency_90d",
  "anaesthesia_fitness_doc",
  "conservative_weeks_4",
]);

/** Validated policy bank JSON (kept here to avoid importing `policy-databank`, which depends on runtime overrides). */
export type ParsedPolicyBankEntry = {
  insurer: PrototypeInsurer;
  rulesetId: string;
  shortTitle: string;
  policyBooklets: { title: string; body: string }[];
  officialReferences?: PolicyOfficialReference[];
  thresholds: PolicyThresholdRow[];
};

export function parsePolicyBankJson(
  raw: unknown,
  expectedInsurer: PrototypeInsurer,
): { ok: true; bank: ParsedPolicyBankEntry } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") return { ok: false, error: "Body must be a JSON object." };
  const o = raw as Record<string, unknown>;

  if (o.insurer !== expectedInsurer) {
    return { ok: false, error: `Field insurer must be "${expectedInsurer}" to match the selected bank.` };
  }
  if (typeof o.rulesetId !== "string" || !o.rulesetId.trim()) return { ok: false, error: "rulesetId (string) required." };
  if (typeof o.shortTitle !== "string" || !o.shortTitle.trim()) return { ok: false, error: "shortTitle (string) required." };

  if (!Array.isArray(o.policyBooklets)) return { ok: false, error: "policyBooklets must be an array." };
  for (const pb of o.policyBooklets) {
    if (!pb || typeof pb !== "object") return { ok: false, error: "Each policyBooklet must be an object." };
    const b = pb as Record<string, unknown>;
    if (typeof b.title !== "string" || typeof b.body !== "string") {
      return { ok: false, error: "Each policyBooklet needs title and body strings." };
    }
  }

  if (o.officialReferences !== undefined) {
    if (!Array.isArray(o.officialReferences)) return { ok: false, error: "officialReferences must be an array when present." };
    for (const ref of o.officialReferences) {
      if (!ref || typeof ref !== "object") return { ok: false, error: "Each officialReference must be an object." };
      const r = ref as Record<string, unknown>;
      if (typeof r.title !== "string" || typeof r.url !== "string" || typeof r.summary !== "string") {
        return { ok: false, error: "Each officialReference needs title, url, and summary strings." };
      }
    }
  }

  if (!Array.isArray(o.thresholds)) return { ok: false, error: "thresholds must be an array." };
  for (const t of o.thresholds) {
    if (!t || typeof t !== "object") return { ok: false, error: "Each threshold must be an object." };
    const row = t as Record<string, unknown>;
    if (typeof row.clauseRef !== "string" || typeof row.ruleText !== "string") {
      return { ok: false, error: "Each threshold needs clauseRef and ruleText strings." };
    }
    if (row.diagnosisHint !== undefined) {
      if (!Array.isArray(row.diagnosisHint) || !row.diagnosisHint.every((x) => typeof x === "string")) {
        return { ok: false, error: "diagnosisHint must be string[] when present." };
      }
    }
    if (row.procedureHint !== undefined) {
      if (!Array.isArray(row.procedureHint) || !row.procedureHint.every((x) => typeof x === "string")) {
        return { ok: false, error: "procedureHint must be string[] when present." };
      }
    }
    if (row.icd10PrefixHint !== undefined) {
      if (!Array.isArray(row.icd10PrefixHint) || !row.icd10PrefixHint.every((x) => typeof x === "string")) {
        return { ok: false, error: "icd10PrefixHint must be string[] when present." };
      }
    }
    if (row.sourceUrl !== undefined && typeof row.sourceUrl !== "string") {
      return { ok: false, error: "sourceUrl must be a string when present." };
    }
    if (row.sourceTitle !== undefined && typeof row.sourceTitle !== "string") {
      return { ok: false, error: "sourceTitle must be a string when present." };
    }
    if (row.weight !== undefined) {
      if (typeof row.weight !== "number" || !Number.isFinite(row.weight)) {
        return { ok: false, error: "weight must be a finite number when present." };
      }
    }
    if (row.chartSignals !== undefined) {
      if (!Array.isArray(row.chartSignals)) return { ok: false, error: "chartSignals must be an array when present." };
      for (const sig of row.chartSignals) {
        if (typeof sig !== "string" || !VALID_CHART_SIGNALS.has(sig as PolicyChartSignal)) {
          return { ok: false, error: `chartSignals contains invalid value: ${String(sig)}` };
        }
      }
    }
    if (row.tags !== undefined) {
      if (!Array.isArray(row.tags) || !row.tags.every((x) => typeof x === "string")) {
        return { ok: false, error: "tags must be string[] when present." };
      }
    }
  }

  return { ok: true, bank: o as ParsedPolicyBankEntry };
}
