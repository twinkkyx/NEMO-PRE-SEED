"use client";

type TrackerStage = "Submitted" | "Under Review" | "Decision" | "Query Raised";

interface SubmissionTrackerProps {
  reference: string;
  submittedAt: string;
  expectedDecision: string;
  currentStage: TrackerStage;
}

const STAGES: Array<Exclude<TrackerStage, "Query Raised">> = ["Submitted", "Under Review", "Decision"];

export function SubmissionTracker({ reference, submittedAt, expectedDecision, currentStage }: SubmissionTrackerProps) {
  const activeIndex = currentStage === "Query Raised" ? 1 : STAGES.indexOf(currentStage);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Active Case Tracker</h3>
          <p className="mt-1 text-xs text-slate-500">Reference: {reference}</p>
        </div>
        <div className="text-right text-xs text-slate-600">
          <p>Submitted: {submittedAt}</p>
          <p>Expected decision: {expectedDecision}</p>
        </div>
      </div>

      <div className="mt-5">
        <div className="flex items-center gap-2">
          {STAGES.map((stage, index) => {
            const done = index <= activeIndex;
            return (
              <div key={stage} className="flex min-w-0 flex-1 items-center gap-2">
                <div className={`h-3 w-3 rounded-full ${done ? "bg-[#2563EB]" : "bg-slate-300"}`} />
                <p className={`text-xs font-medium ${done ? "text-slate-900" : "text-slate-500"}`}>{stage}</p>
                {index < STAGES.length - 1 ? (
                  <div className={`h-[2px] flex-1 ${index < activeIndex ? "bg-[#2563EB]" : "bg-slate-200"}`} />
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-4 rounded-lg border border-blue-100 bg-blue-50 p-3 text-xs text-blue-900">
        {currentStage === "Query Raised" ? (
          <p>
            Query Raised: TPA requested clarification. NeMo has drafted a response and surfaced it for neurologist approval
            before resubmission.
          </p>
        ) : (
          <p>
            Current stage: <span className="font-semibold">{currentStage}</span>. NeMo will notify you when a decision is received.
          </p>
        )}
      </div>
    </section>
  );
}
