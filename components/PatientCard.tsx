import Link from "next/link";
import type {
  DashboardActionItem,
  InProgressCase,
  RecentOutcome,
} from "@/data/simulated-outputs";

type PatientCardProps =
  | {
      variant: "action";
      item: DashboardActionItem;
      ctaHref: string;
      ctaLabel?: string;
    }
  | {
      variant: "progress";
      item: InProgressCase;
    }
  | {
      variant: "outcome";
      item: RecentOutcome;
      ctaHref: string;
      ctaLabel?: string;
    };

function statusPill(status: InProgressCase["status"]) {
  const base = "inline-flex rounded-full px-2 py-1 text-[11px] font-semibold";
  if (status === "Submitted") {
    return <span className={`${base} bg-blue-100 text-blue-900`}>{status}</span>;
  }
  if (status === "Under Review") {
    return <span className={`${base} bg-indigo-100 text-indigo-900`}>{status}</span>;
  }
  return <span className={`${base} bg-amber-100 text-amber-900`}>{status}</span>;
}

export function PatientCard(props: PatientCardProps) {
  if (props.variant === "action") {
    const { item, ctaHref, ctaLabel = "Review & Approve" } = props;
    return (
      <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <p className="text-sm font-semibold text-slate-900">
          {item.patientName}, {item.age}
        </p>
        <p className="mt-1 text-sm text-slate-700">{item.requestedItem}</p>
        <p className="mt-1 text-xs text-slate-500">{item.insurer}</p>
        <p className="mt-3 text-xs font-medium text-amber-700">{item.riskSummary}</p>
        <p className="mt-1 text-xs text-rose-700">{item.timeSensitivity}</p>
        <Link
          href={ctaHref}
          className="mt-4 inline-flex rounded-lg bg-[#2563EB] px-3 py-2 text-xs font-semibold text-white hover:bg-blue-600"
        >
          {ctaLabel}
        </Link>
      </article>
    );
  }

  if (props.variant === "progress") {
    const { item } = props;
    return (
      <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <p className="text-sm font-semibold text-slate-900">{item.patientName}</p>
        <p className="mt-1 text-sm text-slate-700">{item.requestedItem}</p>
        <p className="mt-1 text-xs text-slate-500">{item.insurer}</p>
        <div className="mt-3 text-xs text-slate-600">
          <p>Submitted: {item.submittedOn}</p>
          <p>Expected: {item.estimatedDecision}</p>
        </div>
        <div className="mt-3">{statusPill(item.status)}</div>
      </article>
    );
  }

  const { item, ctaHref, ctaLabel = "View Details" } = props;
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-sm font-semibold text-slate-900">{item.patientName}</p>
      <p className="mt-1 text-sm text-slate-700">{item.requestedItem}</p>
      <div className="mt-3">
        {item.decision === "Approved" ? (
          <span className="inline-flex rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-900">
            Approved
          </span>
        ) : (
          <span className="inline-flex rounded-full bg-rose-100 px-2 py-1 text-[11px] font-semibold text-rose-900">
            Rejected
          </span>
        )}
      </div>
      <p className="mt-2 text-xs text-slate-600">
        {item.decision === "Approved"
          ? `Turnaround time: ${item.turnaroundTime ?? "-"}`
          : `Reason: ${item.denialPreview ?? "-"}`}
      </p>
      <Link href={ctaHref} className="mt-4 inline-flex text-xs font-semibold text-[#2563EB] hover:underline">
        {ctaLabel}
      </Link>
    </article>
  );
}
