import type { PrototypeInsurer } from "@/lib/mock-ehr/merge-pa-form";
import { problemListClinicalString } from "@/lib/mock-ehr/chart-problems";
import type { EhrPatient } from "@/lib/mock-ehr/types";
import { buildChartEvidenceRows, type ExtractedFactRow } from "@/lib/nemo-dynamic-extraction";

export type { ExtractedFactRow } from "@/lib/nemo-dynamic-extraction";

type FormSlice = {
  diagnosis: string;
  plannedProcedure: string;
  insurerName: PrototypeInsurer;
  patientName: string;
  age: string;
  uhid: string;
  reasonForPa: string;
};

export type ExtractionFromChartOpts = {
  formOnlyFallbackRows: ExtractedFactRow[];
  boundClauseRefs?: string[];
};

/** HIS/EHR extraction lines + parsing step copy — chart rows are built only from indexed artefacts (no procedure-template padding). */
export function buildExtractionFromChart(
  chart: EhrPatient | null,
  form: FormSlice,
  opts: ExtractionFromChartOpts,
): { extractedData: ExtractedFactRow[]; parsingLines: string[] } {
  if (!chart) {
    return {
      extractedData: opts.formOnlyFallbackRows,
      parsingLines: parsingLinesWithoutChart(form),
    };
  }

  const extractedData = buildChartEvidenceRows(chart, 14).slice(0, 10);

  const boundLine =
    opts.boundClauseRefs?.length
      ? `Compiled BIND clause refs: ${opts.boundClauseRefs.join(", ")}`
      : "BIND pass produced contextual clause refs from the insurer threshold table";

  const dxChart = problemListClinicalString(chart);
  const parsingLines = [
    `Patient-specific parse: ${chart.name} (${chart.age}y · ${chart.sex}) · UHID ${chart.uhid}`,
    `Insurer lens: ${form.insurerName} — ${boundLine}`,
    `Chart working diagnoses: ${dxChart} — PA diagnosis "${form.diagnosis}" and "${form.plannedProcedure}"`,
    `Indexed artefacts: ${chart.documents.length} document(s), ${chart.labs.length} lab panel(s), ${chart.specialistNotes.length} specialist note(s); conservative weeks on chart: ${chart.conservativeWeeksDocumented}`,
    `Admission anchor ${chart.admissionDate}; chart insurer ${chart.insurerOnFile} vs PA channel ${form.insurerName}`,
    `Output: chart-derived extraction index only (each row maps to a concrete artefact, panel, note, or coded list)`,
  ];

  return { extractedData, parsingLines };
}

function parsingLinesWithoutChart(form: FormSlice): string[] {
  const ins = form.insurerName;
  const snippet =
    form.reasonForPa.length > 110 ? `${form.reasonForPa.slice(0, 110)}…` : form.reasonForPa;
  return [
    `No mock chart matched UHID "${form.uhid}" — parsing from PA form fields only`,
    `Insurer lens: ${ins} — sparse facts; BIND refs still derived from diagnosis + procedure text against ${ins} threshold table`,
    `Declared diagnosis "${form.diagnosis}" · planned "${form.plannedProcedure}"`,
    `Reason-for-PA: "${snippet}"`,
    "Normalised: procedure string, free text, policy metadata — eligibility reflects missing chart artefacts",
    "Next: cross-check compares this index to compiled thresholds",
  ];
}
