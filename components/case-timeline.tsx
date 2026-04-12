import type { TimelineEvent } from "@/lib/types";
import { TIMELINE_EVENT_LABELS } from "@/lib/status-labels";

function formatDt(iso: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

export function CaseTimeline({ events }: { events: TimelineEvent[] }) {
  const sorted = [...events].sort(
    (a, b) => new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime(),
  );

  return (
    <ol className="relative border-l border-slate-200 pl-4">
      {sorted.map((e) => (
        <li key={e.id} className="mb-6 ml-1 last:mb-0">
          <div className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-white bg-slate-400 ring-1 ring-slate-200" />
          <p className="text-xs font-medium text-slate-500">{formatDt(e.occurredAt)}</p>
          <p className="text-sm font-semibold text-slate-900">{e.title}</p>
          <p className="text-xs text-slate-500">{TIMELINE_EVENT_LABELS[e.eventType]}</p>
          {e.detail ? <p className="mt-1 text-sm text-slate-700">{e.detail}</p> : null}
        </li>
      ))}
    </ol>
  );
}
