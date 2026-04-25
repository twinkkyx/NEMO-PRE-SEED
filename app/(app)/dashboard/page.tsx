import { PatientCard } from "@/components/PatientCard";
import {
  SIMULATED_DASHBOARD_ACTION_REQUIRED,
  SIMULATED_DASHBOARD_IN_PROGRESS,
  SIMULATED_DASHBOARD_RECENT_OUTCOMES,
  SIMULATED_INSIGHTS_STRIP,
} from "@/data/simulated-outputs";

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <header className="rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#2563EB]">Neurologist Dashboard</p>
        <h1 className="mt-1 text-2xl font-semibold text-[#0A1628]">Prior authorization command center</h1>
        <p className="mt-2 text-sm text-slate-600">
          Review flagged requests, monitor active submissions with TPAs, and track outcomes.
        </p>
      </header>

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
          <h2 className="text-sm font-semibold text-slate-900">Action Required</h2>
          {SIMULATED_DASHBOARD_ACTION_REQUIRED.map((item) => (
            <PatientCard key={item.id} variant="action" item={item} ctaHref="/new-request" />
          ))}
        </div>

        <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
          <h2 className="text-sm font-semibold text-slate-900">In Progress</h2>
          {SIMULATED_DASHBOARD_IN_PROGRESS.map((item) => (
            <PatientCard key={item.id} variant="progress" item={item} />
          ))}
        </div>

        <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
          <h2 className="text-sm font-semibold text-slate-900">Recent Outcomes</h2>
          {SIMULATED_DASHBOARD_RECENT_OUTCOMES.map((item) => (
            <PatientCard key={item.id} variant="outcome" item={item} ctaHref={`/outcome/${item.id}`} />
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-blue-200 bg-blue-50 px-5 py-4">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-blue-800">NeMo Insights Bar</p>
        <p className="mt-1 text-sm text-blue-950">{SIMULATED_INSIGHTS_STRIP}</p>
      </section>
    </div>
  );
}
