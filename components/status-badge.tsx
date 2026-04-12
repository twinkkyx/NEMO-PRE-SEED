import type { CaseStatus } from "@/lib/types";
import { CASE_STATUS_LABELS } from "@/lib/status-labels";

const styles: Record<CaseStatus, string> = {
  DRAFT_CREATED: "bg-slate-100 text-slate-700 ring-slate-200",
  AWAITING_DOCTOR_REVIEW: "bg-amber-50 text-amber-900 ring-amber-200",
  READY_TO_SUBMIT: "bg-sky-50 text-sky-900 ring-sky-200",
  SUBMITTED_TO_INSURER: "bg-indigo-50 text-indigo-900 ring-indigo-200",
  INSURER_QUERY_RECEIVED: "bg-orange-50 text-orange-900 ring-orange-200",
  NEEDS_MORE_INFO: "bg-orange-50 text-orange-900 ring-orange-200",
  APPROVED: "bg-emerald-50 text-emerald-900 ring-emerald-200",
  PARTIALLY_APPROVED: "bg-teal-50 text-teal-900 ring-teal-200",
  DENIED: "bg-rose-50 text-rose-900 ring-rose-200",
  CLAIM_SETTLED: "bg-emerald-50 text-emerald-900 ring-emerald-200",
};

export function StatusBadge({ status }: { status: CaseStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${styles[status]}`}
    >
      {CASE_STATUS_LABELS[status]}
    </span>
  );
}
