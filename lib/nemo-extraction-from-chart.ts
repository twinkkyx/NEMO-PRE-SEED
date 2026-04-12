import type { PrototypeInsurer } from "@/lib/mock-ehr/merge-pa-form";
import { problemListClinicalString } from "@/lib/mock-ehr/chart-problems";
import type { EhrPatient } from "@/lib/mock-ehr/types";

export type ExtractedFactRow = { id: string; label: string; value: string; source: string };

type FormSlice = {
  diagnosis: string;
  plannedProcedure: string;
  insurerName: PrototypeInsurer;
  patientName: string;
  age: string;
  uhid: string;
  reasonForPa: string;
};

/** HIS/EHR extraction lines + parsing step copy — driven by chart when available. */
export function buildExtractionFromChart(
  chart: EhrPatient | null,
  form: FormSlice,
  procedureFallback: { extractedData: ExtractedFactRow[] },
): { extractedData: ExtractedFactRow[]; parsingLines: string[] } {
  if (!chart) {
    return {
      extractedData: procedureFallback.extractedData,
      parsingLines: parsingLinesWithoutChart(form),
    };
  }

  const fromDocs = chart.documents.slice(0, 3).map((d) => ({
    id: `e-doc-${d.id}`,
    label: d.title,
    value: d.summary.length > 150 ? `${d.summary.slice(0, 150)}…` : d.summary,
    source: `${d.kind} · ${d.effectiveDate}`,
  }));

  const fromLabs = chart.labs.slice(0, 2).map((l, i) => ({
    id: `e-lab-${i}`,
    label: l.panel,
    value: l.impression,
    source: `Lab · ${l.collectedAt}`,
  }));

  const merged: ExtractedFactRow[] = [...fromDocs, ...fromLabs];
  const n0 = chart.specialistNotes[0];
  if (n0) {
    merged.push({
      id: "e-note-0",
      label: `${n0.specialty}: ${n0.headline}`,
      value: n0.signed ? "Signed on chart" : "Signature pending",
      source: `Clinical note · ${n0.dated}`,
    });
  }

  const out: ExtractedFactRow[] = [];
  const seen = new Set<string>();
  for (const row of merged) {
    if (out.length >= 5) break;
    if (seen.has(row.label)) continue;
    seen.add(row.label);
    out.push(row);
  }
  for (const row of procedureFallback.extractedData) {
    if (out.length >= 5) break;
    if (seen.has(row.label)) continue;
    seen.add(row.label);
    out.push(row);
  }

  const ins = form.insurerName;
  const dxChart = problemListClinicalString(chart);
  const parsingLines = [
    `Patient-specific parse: ${chart.name} (${chart.age}y · ${chart.sex}) · UHID ${chart.uhid}`,
    `Insurer lens: ${ins} — facts tagged to ${ins} clause refs from the compiled BIND rows for this encounter`,
    `Chart working diagnoses: ${dxChart} — aligned with PA diagnosis "${form.diagnosis}" and "${form.plannedProcedure}"`,
    `Conservative management documented: ${chart.conservativeWeeksDocumented} week(s) on chart (elective surgery gates)`,
    `Timelines vs ${ins}: admission ${chart.admissionDate}; report dates checked against recency rules for this diagnosis`,
    `Output: insurer-ready index for eligibility replay (trace: source document or panel per line)`,
  ];

  return { extractedData: out, parsingLines };
}

function parsingLinesWithoutChart(form: FormSlice): string[] {
  const ins = form.insurerName;
  const snippet =
    form.reasonForPa.length > 110 ? `${form.reasonForPa.slice(0, 110)}…` : form.reasonForPa;
  return [
    `No mock chart matched UHID "${form.uhid}" — parsing from PA form fields only`,
    `Insurer lens: ${ins} — sparse chart facts; generic mapping to ${ins} threshold IDs where applicable`,
    `Declared diagnosis "${form.diagnosis}" · planned "${form.plannedProcedure}"`,
    `Reason-for-PA: "${snippet}"`,
    "Normalised: procedure string, free text, policy metadata — eligibility will reflect missing chart artefacts",
    "Next: cross-check compares this index to compiled thresholds",
  ];
}
