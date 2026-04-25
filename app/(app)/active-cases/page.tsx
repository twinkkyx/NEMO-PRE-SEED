"use client";

import { useState } from "react";
import Link from "next/link";
import { SubmissionTracker } from "@/components/SubmissionTracker";

const SUBMITTED_AT = "25 April 2026, 11:42 AM";
const REFERENCE = "NEMO-2026-04-4471";

export default function ActiveCasesPage() {
  const [queryRaised, setQueryRaised] = useState(false);

  return (
    <div className="space-y-5">
      <header className="rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-4">
        <p className="text-lg font-semibold text-emerald-900">PA Request Submitted to Medi Assist</p>
        <div className="mt-2 space-y-1 text-sm text-emerald-950">
          <p>Submitted: {SUBMITTED_AT}</p>
          <p>Reference: {REFERENCE}</p>
          <p>Expected Decision: 2-4 working days</p>
        </div>
        <p className="mt-3 text-sm text-emerald-900">
          NeMo will notify you when a decision is received. You can track status in Active Cases.
        </p>
      </header>

      <SubmissionTracker
        reference={REFERENCE}
        submittedAt={SUBMITTED_AT}
        expectedDecision="2-4 working days"
        currentStage={queryRaised ? "Query Raised" : "Under Review"}
      />

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-900">TPA Query Simulation</h2>
        <p className="mt-1 text-sm text-slate-600">
          If TPA raises a query, NeMo auto-drafts the response and routes it for neurologist approval.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setQueryRaised((prev) => !prev)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {queryRaised ? "Mark Query Resolved" : "Simulate Query Raised"}
          </button>
          <Link
            href="/outcome/PA-4471"
            className="rounded-lg bg-[#2563EB] px-3 py-2 text-xs font-semibold text-white hover:bg-blue-600"
          >
            Simulate Decision Outcome
          </Link>
        </div>
      </section>
    </div>
  );
}
