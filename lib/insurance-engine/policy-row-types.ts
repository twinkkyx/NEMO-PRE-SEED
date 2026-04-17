/** Chart artefacts NeMo scores when a threshold row binds (prototype heuristic). */
export type PolicyChartSignal =
  | "id_proof"
  | "insurance_card"
  | "labs_near_admission"
  | "imaging_recency_15d"
  | "signed_surgery_note"
  | "signed_cardiology_note"
  | "angiography_recency_90d"
  | "anaesthesia_fitness_doc"
  | "conservative_weeks_4";

export type PolicyThresholdRow = {
  clauseRef: string;
  ruleText: string;
  diagnosisHint?: string[];
  procedureHint?: string[];
  icd10PrefixHint?: string[];
  sourceUrl?: string;
  sourceTitle?: string;
  chartSignals?: PolicyChartSignal[];
  weight?: number;
  /** When set, row is part of the PA-desk subset (see `compilingPriorAuthLinesFromBankEntry`). */
  tags?: string[];
};
