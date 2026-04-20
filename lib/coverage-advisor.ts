import type { ThresholdCheckResult } from "@/lib/insurance-engine/types";

type CoverageDecision = "likely_covered" | "partial_or_uncertain" | "not_covered_or_high_risk";

export type CoverageAdvisorSummary = {
  decision: CoverageDecision;
  summary: string;
  nextSteps: string[];
};

function failureHints(rows: ThresholdCheckResult[]): string[] {
  const hints: string[] = [];
  for (const row of rows) {
    const text = `${row.question} ${row.source}`.toLowerCase();
    if (
      text.includes("policy") ||
      text.includes("member") ||
      text.includes("id") ||
      text.includes("registration")
    ) {
      hints.push("Confirm policy number and patient identity exactly as shown on the insurer record.");
      continue;
    }
    if (
      text.includes("attach") ||
      text.includes("document") ||
      text.includes("investigation") ||
      text.includes("report")
    ) {
      hints.push("Ask the hospital desk to upload missing reports and supporting documents before final submission.");
      continue;
    }
    if (
      text.includes("narrative") ||
      text.includes("reason text") ||
      text.includes("medical necessity") ||
      text.includes("justification")
    ) {
      hints.push("Request a stronger physician justification note that links diagnosis, tests, and treatment escalation.");
      continue;
    }
    if (text.includes("network") || text.includes("cashless")) {
      hints.push("Verify cashless network eligibility with insurer/TPA before continuing admission.");
      continue;
    }
  }
  return Array.from(new Set(hints));
}

export function buildCoverageAdvisorSummary(checks: ThresholdCheckResult[]): CoverageAdvisorSummary {
  const meaningful = checks.filter((r) => r.id !== "t-final-gate");
  if (meaningful.length === 0) {
    return {
      decision: "partial_or_uncertain",
      summary:
        "Coverage could not be evaluated yet. Run policy checks with patient, diagnosis, and planned treatment details to get a meaningful outlook.",
      nextSteps: [
        "Confirm UHID, policy number, and insurer details.",
        "Re-run coverage advisor after the latest clinical plan is documented.",
      ],
    };
  }
  const failed = meaningful.filter((r) => r.answer === "no");
  const passRatio = meaningful.length > 0 ? (meaningful.length - failed.length) / meaningful.length : 0;

  if (failed.length === 0 && passRatio >= 0.99) {
    return {
      decision: "likely_covered",
      summary:
        "Most eligibility checks passed on the current records. Coverage is likely, but the final paid amount still depends on policy limits, exclusions, and insurer adjudication.",
      nextSteps: [
        "Keep a copy of this coverage advisory and ask the billing desk for an expected non-payable estimate.",
        "Re-check if treatment plan or room category changes during admission.",
      ],
    };
  }

  if (passRatio >= 0.6) {
    const hints = failureHints(failed);
    return {
      decision: "partial_or_uncertain",
      summary:
        "Some policy checks passed, but key items are unresolved. Coverage may be partial unless these gaps are fixed before discharge and final claim settlement.",
      nextSteps:
        hints.length > 0
          ? hints
          : [
              "Review failed checks with hospital insurance desk and insurer TPA.",
              "Ask what amount may become patient-pay if these items remain unresolved.",
            ],
    };
  }

  const hints = failureHints(failed);
  return {
    decision: "not_covered_or_high_risk",
    summary:
      "Multiple critical checks are failing on current data. High risk of denial or large patient-pay component unless policy and documentation gaps are resolved immediately.",
    nextSteps:
      hints.length > 0
        ? hints
        : [
            "Call insurer/TPA with policy schedule details and this treatment plan before proceeding.",
            "Request alternate covered options and expected out-of-pocket estimate in writing.",
          ],
  };
}
