import { InsightsChart } from "@/components/InsightsChart";
import { NemoLearningLog } from "@/components/NemoLearningLog";
import { SIMULATED_INSIGHTS } from "@/data/simulated-outputs";

export default function InsightsPage() {
  return (
    <div className="space-y-5">
      <header className="rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#2563EB]">Insights Dashboard</p>
        <h1 className="mt-1 text-2xl font-semibold text-[#0A1628]">Outcome intelligence and learning loop</h1>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-900">Your Approval Rates</h2>
        <p className="mt-1 text-xs text-slate-600">Approval rates by insurer for recent prior authorization submissions.</p>
        <div className="mt-4">
          <InsightsChart data={SIMULATED_INSIGHTS.approvalRates} />
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-900">Top Denial Reasons (Last 90 Days)</h2>
        <ol className="mt-3 space-y-2 text-sm text-slate-700">
          {SIMULATED_INSIGHTS.topDenialReasons.map((item, index) => (
            <li key={item.reason} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
              <span className="font-semibold text-slate-900">
                {index + 1}. {item.reason}
              </span>
              <span className="ml-2 text-xs text-slate-600">{item.cases} cases</span>
            </li>
          ))}
        </ol>
      </section>

      <NemoLearningLog items={SIMULATED_INSIGHTS.learningLog} />
    </div>
  );
}
