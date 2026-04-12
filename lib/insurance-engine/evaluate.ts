import { evaluatePolicyBankThresholds } from "@/lib/insurance-engine/policy-threshold-evaluate";
import type { EvaluationContext, ThresholdCheckResult } from "@/lib/insurance-engine/types";

export function evaluateThresholds(ctx: EvaluationContext): ThresholdCheckResult[] {
  const rows = evaluatePolicyBankThresholds(ctx);
  const meaningful = rows.filter((r) => r.id !== "t-final-gate");
  const anyNo = meaningful.some((r) => r.answer === "no");
  const out = [...rows];
  const fin = out[out.length - 1];
  if (fin?.id === "t-final-gate") {
    fin.answer = anyNo ? "no" : "yes";
    fin.source = anyNo
      ? "Not yet — something above still needs attention. Fix those items first, then run the check again."
      : "Yes — every line above looks good for this demo, so you could hand this packet to a human reviewer for sign-off.";
  }
  return out;
}
