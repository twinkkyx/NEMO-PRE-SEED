"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ClinicalDocument } from "@/components/ClinicalDocument";
import { SIMULATED_APPEAL_DRAFT, SIMULATED_REJECTION } from "@/data/simulated-outputs";

export default function OutcomePage() {
  const params = useParams();
  const caseId = typeof params.id === "string" ? params.id : SIMULATED_REJECTION.id;

  return (
    <div className="space-y-5">
      <header className="rounded-xl border border-rose-200 bg-rose-50 px-5 py-4">
        <p className="text-lg font-semibold text-rose-900">PA Rejected - {SIMULATED_REJECTION.insurer}</p>
        <p className="mt-2 text-sm text-rose-950">
          Patient: {SIMULATED_REJECTION.patient} | {SIMULATED_REJECTION.requestedItem}
        </p>
        <p className="mt-2 text-sm text-rose-900">Reason: &quot;{SIMULATED_REJECTION.reason}&quot;</p>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-base font-semibold text-slate-900">NeMo Analysis of Rejection</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-700">{SIMULATED_REJECTION.analysis}</p>
        <p className="mt-2 text-sm leading-relaxed text-slate-700">{SIMULATED_REJECTION.explanation}</p>
        <p className="mt-3 text-sm leading-relaxed text-slate-700">
          NeMo has drafted an appeal response. Review below and continue the same review flow.
        </p>
      </section>

      <ClinicalDocument initialText={SIMULATED_APPEAL_DRAFT} title={`Appeal Draft - ${caseId}`} />

      <div className="flex flex-wrap gap-3">
        <Link
          href="/new-request?mode=appeal"
          className="rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600"
        >
          Review Appeal
        </Link>
        <Link href="/active-cases" className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
          Back to Active Cases
        </Link>
      </div>
    </div>
  );
}
