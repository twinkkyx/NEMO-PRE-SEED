import type { PolicyThresholdRow } from "@/lib/insurance-engine/policy-row-types";
import { selectBoundThresholdRows, type PolicyDatabankEntry } from "@/lib/insurance-engine/policy-databank";
import { getProblemList, inferIcd10ForDiagnosis, problemListClinicalString } from "@/lib/mock-ehr/chart-problems";
import type { PrototypeInsurer } from "@/lib/mock-ehr/merge-pa-form";
import type { EhrPatient } from "@/lib/mock-ehr/types";

export type ExtractedFactRow = { id: string; label: string; value: string; source: string };

export type QaSeedRow = { question: string; answer: "yes" | "no"; source: string };

export type PaFormExtractionSlice = {
  diagnosis: string;
  plannedProcedure: string;
  patientName: string;
  uhid: string;
  reasonForPa: string;
  insurerName: PrototypeInsurer;
};

export type DynamicPaProfile = {
  icdHint: string;
  qaSeed: QaSeedRow[];
  boundClauseRefs: string[];
  formOnlyFallbackRows: ExtractedFactRow[];
};

function chartDxLines(chart: EhrPatient | null): string[] {
  if (!chart) return [];
  return [...chart.diagnoses, ...getProblemList(chart).map((r) => r.description)];
}

function clip(s: string, max: number): string {
  const t = s.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max)}…`;
}

export function deriveIcdHintFromChart(chart: EhrPatient | null, formDiagnosis: string): string {
  if (chart) {
    const pl = getProblemList(chart);
    const primary = pl[0];
    if (primary?.icd10) return primary.icd10;
  }
  const d = (formDiagnosis || "").trim();
  if (d) return inferIcd10ForDiagnosis(d);
  return "R69";
}

export function buildChartEvidenceRows(chart: EhrPatient, max = 12): ExtractedFactRow[] {
  const rows: ExtractedFactRow[] = [];

  rows.push({
    id: "e-pl",
    label: "Problem list (ICD-10-CM)",
    value: problemListClinicalString(chart),
    source: "ADT · coded problem list",
  });

  for (let i = 0; i < chart.documents.length; i++) {
    const d = chart.documents[i];
    rows.push({
      id: `e-doc-${d.id}-${i}`,
      label: d.title,
      value: clip(d.summary, 200),
      source: `${d.kind} · ${d.effectiveDate}`,
    });
  }

  chart.labs.forEach((l, i) => {
    rows.push({
      id: `e-lab-${i}`,
      label: l.panel,
      value: clip(l.impression, 220),
      source: `Lab · ${l.collectedAt}`,
    });
  });

  chart.specialistNotes.forEach((n, i) => {
    rows.push({
      id: `e-note-${i}`,
      label: `${n.specialty}: ${clip(n.headline, 100)}`,
      value: n.signed ? "Signed on chart" : "Signature status pending",
      source: `Clinical note · ${n.dated}`,
    });
  });

  const v = chart.vitals?.[chart.vitals.length - 1];
  if (v) {
    rows.push({
      id: "e-vitals",
      label: "Latest vitals",
      value: `BP ${v.bp ?? "—"} · HR ${v.hr ?? "—"} · SpO₂ ${v.spo2 ?? "—"} · Temp ${v.tempC ?? "—"} °C`,
      source: `Flowsheet · ${v.at ?? "admission"}`,
    });
  }

  (chart.medications ?? []).slice(0, 5).forEach((m, i) => {
    rows.push({
      id: `e-med-${i}`,
      label: `Medication — ${m.name}`,
      value: clip(`${m.route} ${m.dose} (${m.status})`.trim(), 140),
      source: `MAR · started ${m.started}`,
    });
  });

  (chart.orders ?? []).slice(0, 5).forEach((o, i) => {
    rows.push({
      id: `e-ord-${i}`,
      label: `Order — ${clip(o.text, 72)}`,
      value: `Status: ${o.status}`,
      source: `CPOE · ${o.orderedAt}`,
    });
  });

  if (chart.encounterSummary) {
    rows.push({
      id: "e-enc",
      label: "Encounter summary",
      value: clip(chart.encounterSummary, 240),
      source: "HIS continuity note",
    });
  }

  rows.push({
    id: "e-insurer",
    label: "Insurer on chart",
    value: `${chart.insurerOnFile} · policy ref ${chart.policyNumberOnFile ?? "—"}`,
    source: "Registration / billing",
  });

  const seen = new Set<string>();
  const out: ExtractedFactRow[] = [];
  for (const r of rows) {
    const key = `${r.label}|${r.source}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(r);
    if (out.length >= max) break;
  }
  return out;
}

export function buildFormOnlyExtractedRows(form: PaFormExtractionSlice): ExtractedFactRow[] {
  const dx = form.diagnosis || "(not stated)";
  const proc = form.plannedProcedure || "(not stated)";
  return [
    {
      id: "f1",
      label: "PA form — patient",
      value: clip(form.patientName || "—", 100),
      source: `MPI · UHID ${form.uhid || "—"}`,
    },
    {
      id: "f2",
      label: "PA form — working diagnosis",
      value: clip(dx, 180),
      source: "PA intake",
    },
    {
      id: "f3",
      label: "PA form — planned care",
      value: clip(proc, 180),
      source: "PA intake",
    },
    {
      id: "f4",
      label: "PA form — reason for authorisation",
      value: clip(form.reasonForPa, 220),
      source: "Free-text narrative",
    },
    {
      id: "f5",
      label: "Coverage channel",
      value: `${form.insurerName} — no mock EHR row linked to this UHID`,
      source: "Eligibility route",
    },
  ];
}

function buildDynamicQaSeed(
  chart: EhrPatient | null,
  diagnosis: string,
  procedure: string,
  bound: PolicyThresholdRow[],
): QaSeedRow[] {
  const dx = (diagnosis || "").trim() || chart?.diagnoses[0] || "documented condition";
  const proc = (procedure || "").trim() || "requested care";
  const refs = bound.map((r) => r.clauseRef).filter(Boolean);

  const fromBound: QaSeedRow[] = bound.slice(0, 3).map((row) => ({
    question: `Clause ${row.clauseRef}: does the indexed chart support "${clip(row.ruleText, 90)}" for this ${dx} / ${proc} request?`,
    answer: "yes" as const,
    source: row.sourceTitle ? `Policy bank · ${row.sourceTitle}` : `Policy bank · ${row.clauseRef}`,
  }));

  const chartQuestions: QaSeedRow[] = [];
  if (chart) {
    const img = chart.documents.find((d) =>
      ["CT", "MRI", "USG", "ECHO", "ANGIOGRAPHY"].includes(d.kind),
    );
    if (img) {
      chartQuestions.push({
        question: `Does ${img.title} (${img.effectiveDate}) index findings that align with "${dx}" and the plan for "${proc}"?`,
        answer: "yes",
        source: `${img.kind} · imaging / cardiology index`,
      });
    }
    const lab0 = chart.labs[0];
    if (lab0) {
      chartQuestions.push({
        question: `Does ${lab0.panel} from ${lab0.collectedAt} anchor laboratory context for admission ${chart.admissionDate}?`,
        answer: "yes",
        source: "Lab middleware",
      });
    }
    const note = chart.specialistNotes.find((n) => n.signed) ?? chart.specialistNotes[0];
    if (note) {
      chartQuestions.push({
        question: `Is ${note.specialty} documentation dated ${note.dated} present for this admission pathway?`,
        answer: note.signed ? "yes" : "no",
        source: "Specialist notes",
      });
    }
  }

  const merged = [...chartQuestions, ...fromBound];
  const filler: QaSeedRow = {
    question: `Across ${refs.length ? refs.slice(0, 6).join(", ") : "compiled insurer rows"}, is documentation coherent for "${dx}" and "${proc}"?`,
    answer: "yes",
    source: "BIND set + chart artefact inventory",
  };

  const out = [...merged];
  while (out.length < 3) out.push(filler);
  return out.slice(0, 3);
}

/** ICD hint, QA seed, BIND refs, and form-only rows — all derived from chart + PA form + policy bank (no static CABG/chole packs). */
export function buildDynamicPaProfile(
  policyBank: PolicyDatabankEntry,
  diagnosis: string,
  procedure: string,
  chart: EhrPatient | null,
  form: PaFormExtractionSlice,
): DynamicPaProfile {
  const chartDx = chartDxLines(chart);
  const chartIcd = chart ? getProblemList(chart).map((r) => r.icd10) : [];
  const bound = selectBoundThresholdRows(policyBank, diagnosis, procedure, chartDx, chartIcd);

  return {
    icdHint: deriveIcdHintFromChart(chart, diagnosis),
    qaSeed: buildDynamicQaSeed(chart, diagnosis, procedure, bound),
    boundClauseRefs: bound.map((r) => r.clauseRef),
    formOnlyFallbackRows: buildFormOnlyExtractedRows(form),
  };
}
