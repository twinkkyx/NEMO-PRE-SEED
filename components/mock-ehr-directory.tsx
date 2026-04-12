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
    <div className="flex min-h-[420px] flex-col rounded-xl border border-slate-200 bg-white shadow-sm lg:flex-row">
      <div className="flex max-h-[min(72vh,640px)] flex-col border-b border-slate-200 lg:w-[min(280px,100%)] lg:border-b-0 lg:border-r">
        <div className="border-b border-slate-100 bg-slate-50 px-3 py-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Patient list</p>
          <p className="text-[11px] text-slate-500">{patients.length} charts · enterprise-style viewer</p>
          <Link
            href="/reference/mock-data"
            className="mt-1 inline-block text-[11px] font-medium text-violet-700 underline decoration-violet-200 underline-offset-2 hover:text-violet-900"
          >
            Edit charts (mock data studio)
          </Link>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, UHID, MRN, ICD-10, diagnosis…"
            className="mt-2 w-full rounded-md border border-slate-200 px-2 py-1.5 text-xs outline-none focus:ring-2 focus:ring-violet-200"
          />
        </div>
        <ul className="flex-1 overflow-y-auto">
          {filtered.map((p) => {
            const sel = p.uhid === selectedUhid;
            const primaryDx = getProblemList(p)[0];
            const dxLine = primaryDx ? formatProblemDxLine(primaryDx) : p.diagnoses[0] ?? "—";
            return (
              <li key={p.uhid} className="border-b border-slate-50">
                <button
                  type="button"
                  onClick={() => onSelect(p)}
                  className={`w-full px-3 py-2 text-left text-xs transition-colors hover:bg-violet-50/80 ${
                    sel ? "bg-violet-50 font-medium text-violet-900" : "text-slate-700"
                  }`}
                >
                  <span className="block truncate font-medium">{p.name}</span>
                  <span className="font-mono text-[10px] text-slate-500">{p.uhid}</span>
                  <span className="mt-0.5 block truncate font-mono text-[10px] text-slate-500">{dxLine}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="min-h-[320px] flex-1 overflow-y-auto p-2 sm:p-3">
        {active ? (
          <SimulatedClinicalEhr patient={active} />
        ) : (
          <p className="text-sm text-slate-500">Choose a patient from the list to inspect the full mock chart.</p>
        )}
      </div>
    </div>
  );
}
