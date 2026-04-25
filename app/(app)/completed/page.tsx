import Link from "next/link";
import { SIMULATED_DASHBOARD_RECENT_OUTCOMES } from "@/data/simulated-outputs";

export default function CompletedPage() {
  return (
    <div className="space-y-5">
      <header className="rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#2563EB]">Completed Cases</p>
        <h1 className="mt-1 text-xl font-semibold text-[#0A1628]">Resolved prior authorization requests</h1>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <ul className="space-y-3">
          {SIMULATED_DASHBOARD_RECENT_OUTCOMES.map((item) => (
            <li key={item.id} className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{item.patientName}</p>
                  <p className="mt-1 text-sm text-slate-700">{item.requestedItem}</p>
                  <p className="mt-1 text-xs text-slate-500">Case ID: {item.id}</p>
                </div>
                <div className="text-right">
                  <span
                    className={`inline-flex rounded-full px-2 py-1 text-[11px] font-semibold ${
                      item.decision === "Approved" ? "bg-emerald-100 text-emerald-900" : "bg-rose-100 text-rose-900"
                    }`}
                  >
                    {item.decision}
                  </span>
                  <p className="mt-2 text-xs text-slate-600">
                    {item.decision === "Approved"
                      ? `Turnaround: ${item.turnaroundTime ?? "-"}`
                      : `Reason: ${item.denialPreview ?? "-"}`}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <Link href="/dashboard" className="inline-flex text-sm font-semibold text-[#2563EB] hover:underline">
        Back to dashboard
      </Link>
    </div>
  );
}
