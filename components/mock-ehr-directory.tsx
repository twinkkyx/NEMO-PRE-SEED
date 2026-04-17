"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { SimulatedClinicalEhr } from "@/components/simulated-clinical-ehr";
import { formatProblemDxLine, getProblemList } from "@/lib/mock-ehr/chart-problems";
import type { EhrPatient } from "@/lib/mock-ehr/types";

export function MockEhrDirectory({
  patients,
  selectedUhid,
  onSelect,
}: {
  patients: readonly EhrPatient[];
  selectedUhid: string;
  onSelect: (p: EhrPatient) => void;
}) {
  const [q, setQ] = useState("");
  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return [...patients];
    return patients.filter((p) => {
      const probs = getProblemList(p);
      return (
        p.name.toLowerCase().includes(t) ||
        p.uhid.toLowerCase().includes(t) ||
        p.mrn.toLowerCase().includes(t) ||
        p.diagnoses.some((d) => d.toLowerCase().includes(t)) ||
        probs.some((r) => r.icd10.toLowerCase().includes(t) || r.description.toLowerCase().includes(t))
      );
    });
  }, [patients, q]);

  const active = patients.find((p) => p.uhid === selectedUhid) ?? null;

  return (
    <div className="flex w-full min-h-[420px] flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 shadow-lg shadow-slate-200/45 ring-1 ring-slate-100/90 lg:min-h-[min(52vh,580px)] lg:flex-row">
      <div className="flex max-h-[min(80vh,720px)] min-h-0 flex-col border-b border-slate-200/80 lg:w-72 lg:max-h-none lg:shrink-0 lg:border-b-0 lg:border-r lg:border-slate-200/80">
        <div className="border-b border-slate-200/60 bg-gradient-to-b from-slate-50 to-white px-3 py-3">
          <p className="text-[11px] font-bold uppercase tracking-widest text-violet-800/90">Patient list</p>
          <p className="mt-0.5 text-[11px] text-slate-600">{patients.length} charts · enterprise viewer</p>
          <Link
            href="/reference/mock-data"
            className="mt-2 inline-flex items-center rounded-md text-[11px] font-semibold text-violet-700 underline decoration-violet-300 underline-offset-2 hover:text-indigo-700"
          >
            Mock data studio →
          </Link>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, UHID, MRN, ICD-10…"
            className="mt-2 w-full rounded-lg border border-slate-200/90 bg-white px-2.5 py-2 text-xs shadow-inner shadow-slate-200/20 outline-none transition focus:border-violet-300 focus:ring-2 focus:ring-violet-200/80"
          />
        </div>
        <ul className="flex-1 overflow-y-auto">
          {filtered.map((p) => {
            const sel = p.uhid === selectedUhid;
            const primaryDx = getProblemList(p)[0];
            const dxLine = primaryDx ? formatProblemDxLine(primaryDx) : p.diagnoses[0] ?? "—";
            return (
              <li key={p.uhid} className="border-b border-slate-100/90">
                <button
                  type="button"
                  onClick={() => onSelect(p)}
                  className={`w-full border-l-[3px] px-3 py-2.5 text-left text-xs transition-all ${
                    sel
                      ? "border-l-violet-600 bg-gradient-to-r from-violet-50 to-indigo-50/40 font-medium text-violet-950 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.6)]"
                      : "border-l-transparent text-slate-700 hover:bg-slate-50/90"
                  }`}
                >
                  <span className="block truncate font-semibold text-slate-900">{p.name}</span>
                  <span className="font-mono text-[10px] text-slate-500">{p.uhid}</span>
                  <span className="mt-0.5 block truncate font-mono text-[10px] text-slate-500">{dxLine}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="min-h-[max(320px,min(48vh,520px))] flex-1 overflow-y-auto bg-gradient-to-br from-slate-50/40 via-white to-violet-50/20 p-2 sm:p-4 lg:min-h-[max(360px,min(56vh,640px))]">
        {active ? (
          <SimulatedClinicalEhr patient={active} />
        ) : (
          <div className="flex h-full min-h-[200px] items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white/60 px-4 text-center">
            <p className="text-sm text-slate-600">Choose a patient from the list to open the full mock chart.</p>
          </div>
        )}
      </div>
    </div>
  );
}
