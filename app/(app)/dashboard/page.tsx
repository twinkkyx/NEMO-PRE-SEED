"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { SessionUser } from "@/lib/types";
import {
  caseVisibleToPhysician,
  type NemoCaseListRow,
  type NemoCaseListStatus,
} from "@/lib/nemo-dashboard-cases";

const SEED_CASES: NemoCaseListRow[] = [
  {
    id: "PA2026123411",
    patient: "Ananya Mehta",
    diagnosis: "Appendicitis",
    insurer: "HDFC Ergo",
    ref: "PA2026123411",
    submittedAt: "12 Apr 2026, 10:22 am",
    status: "Awaiting physician approval",
    treatingPhysicianName: "Dr. Arvind Menon",
  },
  {
    id: "PA2026121089",
    patient: "R. Natarajan",
    diagnosis: "CABG",
    insurer: "Star Health",
    ref: "PA2026121089",
    submittedAt: "11 Apr 2026, 06:41 pm",
    status: "Sent to insurer",
    treatingPhysicianName: "Dr. Meera Iyer",
  },
];

export default function DashboardPage() {
  const router = useRouter();
  const [me, setMe] = useState<SessionUser | null | undefined>(undefined);
  const [submittedCases, setSubmittedCases] = useState<NemoCaseListRow[]>(SEED_CASES);

  useEffect(() => {
    void fetch("/api/auth/me", { credentials: "include" })
      .then((r) => r.json() as Promise<{ user: SessionUser | null }>)
      .then((d) => setMe(d.user ?? null));
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem("nemoCases");
    if (!saved) return;
    try {
      const parsed = JSON.parse(saved) as NemoCaseListRow[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        queueMicrotask(() => {
          setSubmittedCases((prev) => {
            const byId = new Map<string, NemoCaseListRow>();
            for (const p of prev) byId.set(p.id, p);
            for (const p of parsed) byId.set(p.id, p);
            return Array.from(byId.values());
          });
        });
      }
    } catch {
      // Ignore invalid local storage payloads.
    }
  }, []);

  const isDoctor = me?.role === "doctor";
  const isLoadingMe = me === undefined;

  const visibleCases = isDoctor
    ? submittedCases.filter((c) => caseVisibleToPhysician(me!.name, c))
    : submittedCases;

  function statusPill(status: NemoCaseListStatus) {
    const base = "inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide";
    if (status === "Approved")
      return <span className={`${base} bg-emerald-100 text-emerald-900 ring-1 ring-emerald-200/80`}>{status}</span>;
    if (status === "Rejected")
      return <span className={`${base} bg-rose-100 text-rose-900 ring-1 ring-rose-200/80`}>{status}</span>;
    if (status === "Query raised")
      return <span className={`${base} bg-amber-100 text-amber-950 ring-1 ring-amber-200/80`}>{status}</span>;
    if (status === "Sent to insurer")
      return <span className={`${base} bg-sky-100 text-sky-950 ring-1 ring-sky-200/80`}>{status}</span>;
    if (status === "Awaiting physician approval")
      return <span className={`${base} bg-teal-100 text-teal-950 ring-1 ring-teal-200/80`}>{status}</span>;
    return <span className={`${base} bg-violet-100 text-violet-900 ring-1 ring-violet-200/80`}>{status}</span>;
  }

  return (
    <div className="space-y-8">
      <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white/90 p-6 shadow-lg shadow-slate-200/40 ring-1 ring-white/60 backdrop-blur-sm">
        <div
          className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-gradient-to-br from-violet-400/25 to-indigo-400/15 blur-2xl"
          aria-hidden
        />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-violet-700/90">
              {isDoctor ? "Clinical" : "TPA desk"}
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              {isDoctor ? "PA approvals for you" : "Pre-authorisation cases"}
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-slate-600">
              {isDoctor
                ? "Prior auth packets the TPA desk completed and routed to you for sign-off. Approve from the case detail to release to insurer submission."
                : "Track PAs sent for physician approval and those already forwarded. Start a new intake with the NeMo flow."}
            </p>
            {isDoctor && !isLoadingMe && visibleCases.length === 0 ? (
              <p className="max-w-xl text-xs leading-relaxed text-slate-500">
                Demo: complete a PA as the TPA for a patient whose chart lists you as attending (e.g. Dr. Arvind Menon on the
                in-patient catalogue), or open the sample row if your browser still has seed data.
              </p>
            ) : null}
          </div>
          {!isDoctor && !isLoadingMe ? (
            <Link
              href="/cases/new"
              className="inline-flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-violet-500/25 transition hover:from-violet-500 hover:to-indigo-500 hover:shadow-lg hover:shadow-violet-500/30"
            >
              Create new PA case
            </Link>
          ) : null}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 shadow-md shadow-slate-200/35 ring-1 ring-slate-100/80">
        <div className="border-b border-slate-100 bg-gradient-to-r from-slate-50/90 to-violet-50/30 px-5 py-4">
          <h2 className="text-sm font-semibold text-slate-900">
            {isDoctor ? "Awaiting your sign-off" : "All PA cases"}
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            {isDoctor
              ? "Rows match the treating physician on the chart where possible."
              : "Includes packages pending physician approval and those already sent to the insurer."}
          </p>
        </div>
        <div className="overflow-x-auto px-2 pb-2">
          {isLoadingMe ? (
            <p className="px-3 py-6 text-sm text-slate-500">Loading your desk…</p>
          ) : visibleCases.length === 0 ? (
            <p className="px-3 py-6 text-sm text-slate-600">No cases to show.</p>
          ) : (
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-3 py-3">Patient</th>
                  <th className="px-3 py-3">Diagnosis</th>
                  <th className="px-3 py-3">Insurer</th>
                  {!isDoctor ? <th className="px-3 py-3">Treating MD</th> : null}
                  <th className="px-3 py-3">Reference</th>
                  <th className="px-3 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="text-slate-800">
                {visibleCases.map((c) => (
                  <tr
                    key={c.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => router.push(`/dashboard/pa/${encodeURIComponent(c.id)}`)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        router.push(`/dashboard/pa/${encodeURIComponent(c.id)}`);
                      }
                    }}
                    className="cursor-pointer border-t border-slate-100 transition-colors odd:bg-slate-50/40 hover:bg-violet-50/50 focus:bg-violet-50/60 focus:outline-none focus:ring-2 focus:ring-violet-300/50"
                  >
                    <td className="px-3 py-3 font-medium text-slate-900">{c.patient}</td>
                    <td className="px-3 py-3">{c.diagnosis}</td>
                    <td className="px-3 py-3 text-slate-700">{c.insurer}</td>
                    {!isDoctor ? (
                      <td className="px-3 py-3 text-xs text-slate-600">{c.treatingPhysicianName ?? "—"}</td>
                    ) : null}
                    <td className="px-3 py-3 font-mono text-xs text-slate-600">{c.ref}</td>
                    <td className="px-3 py-3">{statusPill(c.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
