import type { PolicyDatabankEntry } from "@/lib/insurance-engine/policy-databank";
import {
  compilingLinesFromBankEntry,
  compilingPriorAuthLinesFromBankEntry,
  selectBoundPriorAuthRows,
  selectBoundThresholdRows,
} from "@/lib/insurance-engine/policy-databank";
import { chartEvidenceScoreForRow } from "@/lib/insurance-engine/threshold-chart-evidence";
import type { EhrPatient } from "@/lib/mock-ehr/types";
import type { PrototypeInsurer } from "@/lib/mock-ehr/merge-pa-form";
import { formatProblemDxLine, getProblemList } from "@/lib/mock-ehr/chart-problems";

export type PolicyClauseInsight = {
  clauseRef: string;
  ruleText: string;
  /** Whether this row bound for the encounter string + ICD context */
  bound: boolean;
  /** 0–1 when chartSignals exist; otherwise null */
  chartEvidenceScore: number | null;
  weight: number;
  sourceUrl?: string;
  /** Present when this row is part of the PA-desk tagged subset */
  priorAuth?: boolean;
};

/**
 * Server-side snapshot: which clauses bind and how strongly the structured chart supports them.
 * Used by NeMo run-context so the UI can show the same story as eligibility without re-fetching everything.
 */
export function buildPolicyRunInsights(
  policyBank: PolicyDatabankEntry,
  insurer: PrototypeInsurer,
  diagnosis: string,
  plannedProcedure: string,
  chart: EhrPatient | null,
  asOfDate: string,
): {
  clauses: PolicyClauseInsight[];
  compilingPreview: string[];
  priorAuthClauses: PolicyClauseInsight[];
  priorAuthCompilingPreview: string[];
} {
  if (!chart) {
    return { clauses: [], compilingPreview: [], priorAuthClauses: [], priorAuthCompilingPreview: [] };
  }
  const pl = getProblemList(chart);
  const chartDx = pl.map((r) => formatProblemDxLine(r));
  const chartIcd = pl.map((r) => r.icd10);
  const bound = selectBoundThresholdRows(policyBank, diagnosis, plannedProcedure, chartDx, chartIcd);
  const boundSet = new Set(bound.map((r) => r.clauseRef));
  const clauses: PolicyClauseInsight[] = policyBank.thresholds.map((row) => {
    const isBound = boundSet.has(row.clauseRef);
    const ev =
      isBound && row.chartSignals?.length ? chartEvidenceScoreForRow(row, chart, asOfDate) : null;
    return {
      clauseRef: row.clauseRef,
      ruleText: row.ruleText,
      bound: isBound,
      chartEvidenceScore: ev,
      weight: row.weight ?? 1,
      sourceUrl: row.sourceUrl,
      priorAuth: row.tags?.includes("prior_auth"),
    };
  });

  const boundPa = selectBoundPriorAuthRows(policyBank, diagnosis, plannedProcedure, chartDx, chartIcd);
  const boundPaSet = new Set(boundPa.map((r) => r.clauseRef));
  const priorAuthClauses: PolicyClauseInsight[] = policyBank.thresholds
    .filter((row) => row.tags?.includes("prior_auth"))
    .map((row) => {
      const isBound = boundPaSet.has(row.clauseRef);
      const ev =
        isBound && row.chartSignals?.length ? chartEvidenceScoreForRow(row, chart, asOfDate) : null;
      return {
        clauseRef: row.clauseRef,
        ruleText: row.ruleText,
        bound: isBound,
        chartEvidenceScore: ev,
        weight: row.weight ?? 1,
        sourceUrl: row.sourceUrl,
        priorAuth: true,
      };
    });

  const chartFacts = {
    docCount: chart.documents.length,
    labCount: chart.labs.length,
    admissionDate: chart.admissionDate,
    patientName: chart.name,
    age: chart.age,
    uhid: chart.uhid,
    chartDiagnoses: chartDx,
    chartIcd10Codes: chartIcd,
    asOfDate,
    ehr: chart,
  };
  const compilingPreview = compilingLinesFromBankEntry(
    policyBank,
    insurer,
    diagnosis,
    plannedProcedure,
    chartFacts,
  ).slice(0, 40);
  const priorAuthCompilingPreview = compilingPriorAuthLinesFromBankEntry(
    policyBank,
    insurer,
    diagnosis,
    plannedProcedure,
    chartFacts,
  ).slice(0, 35);
  return { clauses, compilingPreview, priorAuthClauses, priorAuthCompilingPreview };
}
