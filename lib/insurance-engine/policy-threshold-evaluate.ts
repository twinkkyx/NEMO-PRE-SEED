import { analyzeHdfcMedicalNecessityNarrative } from "@/lib/insurance-engine/hdfc-medical-necessity-narrative";
import {
  getPolicyBank,
  selectBoundThresholdRows,
  toPrototypeInsurer,
  type PolicyThresholdRow,
} from "@/lib/insurance-engine/policy-databank";
import { chartEvidenceGapsForRow, chartEvidenceScoreForRow } from "@/lib/insurance-engine/threshold-chart-evidence";
import type { EvaluationContext, ThresholdCheckResult } from "@/lib/insurance-engine/types";
import type { EhrDocKind } from "@/lib/mock-ehr/types";

function daysBetween(isoA: string, isoB: string): number {
  const a = new Date(isoA + "T12:00:00Z").getTime();
  const b = new Date(isoB + "T12:00:00Z").getTime();
  return Math.floor(Math.abs(b - a) / (24 * 60 * 60 * 1000));
}

function latestDocOfKinds(ehr: EvaluationContext["ehr"], kinds: EhrDocKind[]) {
  const hits = ehr.documents.filter((d) => kinds.includes(d.kind));
  if (hits.length === 0) return null;
  return hits.sort((a, b) => (a.effectiveDate < b.effectiveDate ? 1 : -1))[0]!;
}

function latestLab(ehr: EvaluationContext["ehr"]) {
  if (ehr.labs.length === 0) return null;
  return [...ehr.labs].sort((a, b) => (a.collectedAt < b.collectedAt ? 1 : -1))[0]!;
}

function hasSignedSpecialist(ehr: EvaluationContext["ehr"], specialtyNeedles: string[]) {
  return ehr.specialistNotes.some(
    (n) => n.signed && specialtyNeedles.some((s) => n.specialty.toLowerCase().includes(s.toLowerCase())),
  );
}

function chartDiagnosisStrings(ehr: EvaluationContext["ehr"]): string[] {
  return [...(ehr.diagnoses ?? []), ...(ehr.problemList?.map((p) => p.description) ?? [])];
}

function chartIcdStrings(ehr: EvaluationContext["ehr"]): string[] {
  return (ehr.problemList ?? []).map((p) => p.icd10.trim()).filter(Boolean);
}

function asQuestion(row: PolicyThresholdRow): string {
  return row.ruleText;
}

function withClause(row: PolicyThresholdRow, detail: string): string {
  return `${row.clauseRef}: ${detail}`;
}

function evalShPolicyLink(row: PolicyThresholdRow, ctx: EvaluationContext): ThresholdCheckResult {
  const policyMatch =
    ctx.policyNumber.trim().length > 0 &&
    ctx.ehr.policyNumberOnFile.trim().toUpperCase() === ctx.policyNumber.trim().toUpperCase();
  return {
    id: row.clauseRef,
    question: asQuestion(row),
    answer: policyMatch ? "yes" : "no",
    source: policyMatch
      ? withClause(
          row,
          `The number on the chart (${ctx.ehr.policyNumberOnFile}) matches what you entered, as of ${ctx.asOfDate}.`,
        )
      : withClause(
          row,
          `The chart shows policy ${ctx.ehr.policyNumberOnFile}, but the request has ${ctx.policyNumber || "nothing typed"}.`,
        ),
  };
}

function evalPatientRegistrationMatch(row: PolicyThresholdRow, ctx: EvaluationContext): ThresholdCheckResult {
  const formNorm = ctx.patientName.trim().toLowerCase().replace(/\s+/g, " ");
  const ehrNorm = ctx.ehr.name.trim().toLowerCase().replace(/\s+/g, " ");
  const nameOk = formNorm.length > 0 && formNorm === ehrNorm;
  const uhidOk = ctx.ehr.uhid.length > 3;
  const pass = nameOk && uhidOk;
  let detail: string;
  if (!nameOk) {
    detail = `Name on request “${ctx.patientName}” does not match registration “${ctx.ehr.name}”.`;
  } else if (!uhidOk) {
    detail = "Hospital ID on the chart looks too short or incomplete.";
  } else {
    detail = `Name matches registration (“${ctx.ehr.name}”) and hospital ID ${ctx.ehr.uhid} is usable as of ${ctx.asOfDate}.`;
  }
  return {
    id: row.clauseRef,
    question: asQuestion(row),
    answer: pass ? "yes" : "no",
    source: withClause(row, detail),
  };
}

function evalShSurgeonSign(row: PolicyThresholdRow, ctx: EvaluationContext): ThresholdCheckResult {
  const surgeon = hasSignedSpecialist(ctx.ehr, ["surgery", "surgical", "surgeon"]);
  return {
    id: row.clauseRef,
    question: asQuestion(row),
    answer: surgeon ? "yes" : "no",
    source: surgeon
      ? withClause(row, "A signed note from a surgery-type specialist is present on the chart.")
      : withClause(row, "No signed surgical recommendation found in specialist notes for this pathway."),
  };
}

function evalShSurgImaging(row: PolicyThresholdRow, ctx: EvaluationContext): ThresholdCheckResult {
  const usg = latestDocOfKinds(ctx.ehr, ["USG", "CT"]);
  const maxDays = 15;
  if (!usg) {
    return {
      id: row.clauseRef,
      question: asQuestion(row),
      answer: "no",
      source: withClause(
        row,
        `No ultrasound or CT found to compare to the request anchor date (${ctx.asOfDate}).`,
      ),
    };
  }
  const d = daysBetween(usg.effectiveDate, ctx.asOfDate);
  const pass = d <= maxDays;
  return {
    id: row.clauseRef,
    question: asQuestion(row),
    answer: pass ? "yes" : "no",
    source: pass
      ? withClause(
          row,
          `Latest ${usg.kind === "USG" ? "ultrasound" : "CT"} (“${usg.title}”) dated ${usg.effectiveDate}, ${d} day(s) before ${ctx.asOfDate} (inside ${maxDays} days).`,
        )
      : withClause(
          row,
          `Latest scan is ${d} day(s) from ${ctx.asOfDate}; policy text expects imaging within about ${maxDays} days for this bound clause.`,
        ),
  };
}

function evalShLabAdm(row: PolicyThresholdRow, ctx: EvaluationContext): ThresholdCheckResult {
  const lab = latestLab(ctx.ehr);
  if (!lab) {
    return {
      id: row.clauseRef,
      question: asQuestion(row),
      answer: "no",
      source: withClause(row, "No lab rows on the chart to compare to admission."),
    };
  }
  const d = daysBetween(lab.collectedAt, ctx.ehr.admissionDate);
  const pass = d <= 7;
  return {
    id: row.clauseRef,
    question: asQuestion(row),
    answer: pass ? "yes" : "no",
    source: pass
      ? withClause(
          row,
          `Latest panel “${lab.panel}” collected ${lab.collectedAt}, ${d} day(s) from admission ${ctx.ehr.admissionDate}.`,
        )
      : withClause(
          row,
          `Labs at ${lab.collectedAt} are ${d} day(s) from admission ${ctx.ehr.admissionDate}; expect baseline within about a week for this bound clause.`,
        ),
  };
}

function evalShCvAngio(row: PolicyThresholdRow, ctx: EvaluationContext): ThresholdCheckResult {
  const angio = latestDocOfKinds(ctx.ehr, ["ANGIOGRAPHY"]);
  if (!angio) {
    return {
      id: row.clauseRef,
      question: asQuestion(row),
      answer: "no",
      source: withClause(row, "No cath / angiography report on the chart for this bypass pathway."),
    };
  }
  const d = daysBetween(angio.effectiveDate, ctx.asOfDate);
  const pass = d <= 90;
  return {
    id: row.clauseRef,
    question: asQuestion(row),
    answer: pass ? "yes" : "no",
    source: pass
      ? withClause(row, `Cath report dated ${angio.effectiveDate}, ${d} day(s) from ${ctx.asOfDate} (inside 90 days).`)
      : withClause(row, `Cath from ${angio.effectiveDate} is ${d} day(s) old vs ${ctx.asOfDate} — outside the usual 90-day window.`),
  };
}

function evalShCvFit(row: PolicyThresholdRow, ctx: EvaluationContext): ThresholdCheckResult {
  const fit = ctx.ehr.documents.some((d) => d.kind === "ANESTHESIA_FITNESS");
  return {
    id: row.clauseRef,
    question: asQuestion(row),
    answer: fit ? "yes" : "no",
    source: fit
      ? withClause(row, "Anaesthesia fitness / clearance appears in chart attachments.")
      : withClause(row, "No anaesthesia clearance document found for this cardiac surgery pathway."),
  };
}

function evalShCons4w(row: PolicyThresholdRow, ctx: EvaluationContext): ThresholdCheckResult {
  const minW = 4;
  const pass = ctx.ehr.conservativeWeeksDocumented >= minW;
  return {
    id: row.clauseRef,
    question: asQuestion(row),
    answer: pass ? "yes" : "no",
    source: pass
      ? withClause(row, `Chart documents ${ctx.ehr.conservativeWeeksDocumented} week(s) of conservative care (≥ ${minW}).`)
      : withClause(
          row,
          `Chart shows only ${ctx.ehr.conservativeWeeksDocumented} week(s) of conservative care; this clause expects at least ${minW}.`,
        ),
  };
}

function evalShKyc(row: PolicyThresholdRow, ctx: EvaluationContext): ThresholdCheckResult {
  const hasId = ctx.ehr.documents.some((d) => d.kind === "ID_PROOF");
  const hasCard = ctx.ehr.documents.some((d) => d.kind === "INSURANCE_CARD");
  const pass = hasId && hasCard;
  return {
    id: row.clauseRef,
    question: asQuestion(row),
    answer: pass ? "yes" : "no",
    source: pass
      ? withClause(row, "Government ID and insurance card both appear in the chart bundle.")
      : withClause(row, "Missing ID scan and/or insurance card image in the attachments we can see."),
  };
}

function evalShNarrMin(row: PolicyThresholdRow, ctx: EvaluationContext): ThresholdCheckResult {
  const narrative = (ctx.physicianJustification ?? ctx.reasonForPa).trim();
  const pass = narrative.length >= 25;
  return {
    id: row.clauseRef,
    question: asQuestion(row),
    answer: pass ? "yes" : "no",
    source: pass
      ? withClause(row, `Clinical narrative is ${narrative.length} characters — enough for a short paragraph.`)
      : withClause(row, "Clinical narrative is still very short; add a few sentences a reviewer can read once."),
  };
}

function evalHdfcNecTxt(row: PolicyThresholdRow, ctx: EvaluationContext): ThresholdCheckResult {
  const pass = analyzeHdfcMedicalNecessityNarrative(ctx.physicianJustification ?? ctx.reasonForPa).pass;
  return {
    id: row.clauseRef,
    question: asQuestion(row),
    answer: pass ? "yes" : "no",
    source: pass
      ? withClause(row, "The written reason reads like a connected story: escalation, conservative course, and diagnostics.")
      : withClause(
          row,
          "The reason text still looks thin for HDFC — spell out what was tried first, what tests show, and why admission or the plan is needed.",
        ),
  };
}

function evalHdfcProcMap(row: PolicyThresholdRow, ctx: EvaluationContext): ThresholdCheckResult {
  const proc = ctx.plannedProcedure.trim();
  const pass = proc.length > 8;
  return {
    id: row.clauseRef,
    question: asQuestion(row),
    answer: pass ? "yes" : "no",
    source: pass
      ? withClause(row, `Planned care line (${proc.length} characters) is readable for schedule mapping.`)
      : withClause(row, "Add a few more words so the desk can see which admission or procedure bucket this is."),
  };
}

function evalHdfcNet(row: PolicyThresholdRow, ctx: EvaluationContext): ThresholdCheckResult {
  return {
    id: row.clauseRef,
    question: asQuestion(row),
    answer: "yes",
    source: withClause(row, `${ctx.insurer} demo treats this hospital as on-network for the active plan snapshot.`),
  };
}

function evalHdfcAttachCore(row: PolicyThresholdRow, ctx: EvaluationContext): ThresholdCheckResult {
  const hasId = ctx.ehr.documents.some((d) => d.kind === "ID_PROOF");
  const hasInv = ctx.ehr.documents.some((d) => ["USG", "CT", "MRI", "LAB_PANEL", "ECHO", "ANGIOGRAPHY"].includes(d.kind));
  const pass = hasId && hasInv;
  return {
    id: row.clauseRef,
    question: asQuestion(row),
    answer: pass ? "yes" : "no",
    source: pass
      ? withClause(row, "ID is on file and at least one investigation-style document is attached.")
      : withClause(row, "Need both ID and an investigation/report attachment visible in the chart for this clause."),
  };
}

function evaluateBoundRow(row: PolicyThresholdRow, ctx: EvaluationContext): ThresholdCheckResult {
  switch (row.clauseRef) {
    case "SH-PA-§4.1":
      return evalShPolicyLink(row, ctx);
    case "SH-ID-REG":
      return evalPatientRegistrationMatch(row, ctx);
    case "HDFC-ID-LINK":
      return evalPatientRegistrationMatch(row, ctx);
    case "SH-SURG-SIGN":
      return evalShSurgeonSign(row, ctx);
    case "SH-SURG-IMG-15":
      return evalShSurgImaging(row, ctx);
    case "SH-LAB-ADM-7":
      return evalShLabAdm(row, ctx);
    case "SH-CV-ANG-90":
      return evalShCvAngio(row, ctx);
    case "SH-CV-FIT":
      return evalShCvFit(row, ctx);
    case "SH-CONS-4W":
      return evalShCons4w(row, ctx);
    case "SH-KYC":
      return evalShKyc(row, ctx);
    case "SH-NARR-MIN":
      return evalShNarrMin(row, ctx);
    case "HDFC-NEC-TXT":
      return evalHdfcNecTxt(row, ctx);
    case "HDFC-PROC-MAP":
      return evalHdfcProcMap(row, ctx);
    case "HDFC-NET":
      return evalHdfcNet(row, ctx);
    case "HDFC-ATTACH-CORE":
      return evalHdfcAttachCore(row, ctx);
    default:
      if (row.chartSignals?.length) {
        const ev = chartEvidenceScoreForRow(row, ctx.ehr, ctx.asOfDate);
        const gaps = chartEvidenceGapsForRow(row, ctx.ehr, ctx.asOfDate);
        const pass = ev >= 0.75;
        const ref = row.sourceUrl ? ` Public anchor: ${row.sourceUrl}` : "";
        return {
          id: row.clauseRef,
          question: asQuestion(row),
          answer: pass ? "yes" : "no",
          source: withClause(
            row,
            `Planned intervention: "${ctx.plannedProcedure}". Chart evidence score ${ev.toFixed(2)} across [${row.chartSignals.join(
              ", ",
            )}]. ${gaps.length ? `Missing signals: ${gaps.join(", ")}.` : "All listed signals are present on the chart."}${ref}`,
          ),
        };
      }
      return {
        id: row.clauseRef,
        question: asQuestion(row),
        answer: "yes",
        source: withClause(
          row,
          `This clause is bound for this encounter but has no automated chart signal in the prototype yet — treated as satisfied so the run can continue.`,
        ),
      };
  }
}

/**
 * Builds the eligibility checklist from the **same** policy-bank rows that “Compiling insurer thresholds” BINDs,
 * then replays each line against the mock chart + PA snapshot.
 */
export function evaluatePolicyBankThresholds(ctx: EvaluationContext): ThresholdCheckResult[] {
  const bank = getPolicyBank(toPrototypeInsurer(ctx.insurer));
  const chartDx = chartDiagnosisStrings(ctx.ehr);
  const chartIcd = chartIcdStrings(ctx.ehr);
  const bound = selectBoundThresholdRows(bank, ctx.diagnosis, ctx.plannedProcedure, chartDx, chartIcd);
  const evaluated = bound.map((row) => evaluateBoundRow(row, ctx));
  const anyNo = evaluated.some((r) => r.answer === "no");
  const gate: ThresholdCheckResult = {
    id: "t-final-gate",
    question: "Overall — is this packet ready to move forward for insurer sign-off?",
    answer: anyNo ? "no" : "yes",
    source: anyNo
      ? "Not yet — one or more policy clauses bound to this encounter still read as failing against the chart."
      : "Yes — every bound clause from the active policy bank passed on this chart snapshot.",
  };
  return [...evaluated, gate];
}
