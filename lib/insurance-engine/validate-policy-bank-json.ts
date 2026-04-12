import type { PrototypeInsurer } from "@/lib/mock-ehr/merge-pa-form";

/** Validated policy bank JSON (kept here to avoid importing `policy-databank`, which depends on runtime overrides). */
export type ParsedPolicyBankEntry = {
  insurer: PrototypeInsurer;
  rulesetId: string;
  shortTitle: string;
  policyBooklets: { title: string; body: string }[];
  thresholds: {
    clauseRef: string;
    ruleText: string;
    diagnosisHint?: string[];
    procedureHint?: string[];
  }[];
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
  }

  return { ok: true, bank: o as ParsedPolicyBankEntry };
}
