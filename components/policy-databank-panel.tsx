"use client";

import { getPolicyBank, type PolicyDatabankEntry } from "@/lib/insurance-engine/policy-databank";
import type { PrototypeInsurer } from "@/lib/mock-ehr/merge-pa-form";

type PanelLayout = "compare" | "patient";

export function PolicyDatabankPanel({
  highlightInsurer,
  layout = "compare",
  /** When set (e.g. from GET /api/nemo/run-context), shows the same bank NeMo pulled server-side. */
  activePolicyBank,
}: {
  highlightInsurer: PrototypeInsurer;
  /** `patient`: only the active insurer’s bank (from chart / PA). `compare`: both side by side (reference). */
  layout?: PanelLayout;
  activePolicyBank?: PolicyDatabankEntry | null;
}) {
  const banks =
    layout === "patient"
      ? ([activePolicyBank ?? getPolicyBank(highlightInsurer)] as const)
      : ([getPolicyBank("Star Health"), getPolicyBank("HDFC Ergo")] as const);

  return (
    <div className={layout === "patient" ? "max-w-3xl" : "grid gap-4 lg:grid-cols-2"}>
      {banks.map((b) => {
        const hi = b.insurer === highlightInsurer;
        return (
          <section
            key={b.insurer}
            className={`flex max-h-[480px] flex-col rounded-xl border bg-white shadow-sm ${
              hi || layout === "patient" ? "border-violet-300 ring-2 ring-violet-100" : "border-slate-200"
            }`}
          >
            <header className="border-b border-slate-100 bg-slate-50 px-3 py-2">
              <h3 className="text-sm font-semibold text-slate-900">{b.shortTitle}</h3>
              <p className="font-mono text-[10px] text-slate-500">{b.rulesetId}</p>
              {layout === "compare" && hi ? <p className="mt-1 text-[10px] font-medium text-violet-700">Matches PA insurer</p> : null}
              {layout === "patient" ? (
                <p className="mt-1 text-[10px] font-medium text-violet-700">Active for this patient / case</p>
              ) : null}
            </header>
            <div className="flex-1 space-y-3 overflow-y-auto p-3">
              <div>
                <p className="mb-1 text-[10px] font-semibold uppercase text-slate-500">Policy booklets (excerpts)</p>
                <ul className="space-y-2">
                  {b.policyBooklets.map((pb) => (
                    <li key={pb.title} className="rounded-md border border-slate-100 bg-slate-50/50 p-2">
                      <p className="text-xs font-semibold text-slate-800">{pb.title}</p>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{pb.body}</p>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="mb-1 text-[10px] font-semibold uppercase text-slate-500">
                  Threshold table (NeMo compiles dynamically)
                </p>
                <table className="w-full text-left text-[10px]">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-1 pr-2 font-medium">Clause</th>
                      <th className="py-1 font-medium">Rule</th>
                    </tr>
                  </thead>
                  <tbody>
                    {b.thresholds.map((t) => (
                      <tr key={t.clauseRef} className="border-b border-slate-50 align-top text-slate-700">
                        <td className="py-1.5 pr-2 font-mono text-violet-800">{t.clauseRef}</td>
                        <td className="py-1.5">{t.ruleText}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
