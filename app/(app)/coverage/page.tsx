"use client";

import { useMemo, useState } from "react";
import { buildCoverageAdvisorSummary } from "@/lib/coverage-advisor";

type CoverageCheck = {
  id: string;
  question: string;
  answer: "yes" | "no";
  source: string;
};

type CoverageApiResponse = {
  checks?: CoverageCheck[];
  error?: string;
};

export default function CoveragePage() {
  const [form, setForm] = useState({
    uhid: "UHID-DEMO-APPEND",
    patientName: "",
    insurerName: "HDFC Ergo",
    diagnosis: "",
    plannedProcedure: "",
    policyNumber: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checks, setChecks] = useState<CoverageCheck[]>([]);

  const summary = useMemo(() => buildCoverageAdvisorSummary(checks), [checks]);

  async function runAdvisor() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/pa/eligibility", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json().catch(() => ({}))) as CoverageApiResponse;
      if (!res.ok) {
        setError(typeof data.error === "string" ? data.error : "Could not evaluate coverage right now.");
        setChecks([]);
        return;
      }
      setChecks(Array.isArray(data.checks) ? data.checks : []);
    } catch {
      setError("Could not evaluate coverage right now.");
      setChecks([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="rounded-2xl border border-cyan-200/80 bg-white/95 p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-cyan-700/90">Patient coverage advisor</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
          Check policy fit before discharge billing shock
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-600">
          This view translates policy and pre-auth checks into plain language for patients. It does not replace insurer final
          adjudication, but it helps identify likely denials and out-of-pocket risk early.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-900">Treatment + policy context</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-medium text-slate-700">
              UHID / Hospital ID
              <input
                value={form.uhid}
                onChange={(e) => setForm((p) => ({ ...p, uhid: e.target.value }))}
                className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-cyan-300"
              />
            </label>
            <label className="text-xs font-medium text-slate-700">
              Policy number (optional override)
              <input
                value={form.policyNumber}
                onChange={(e) => setForm((p) => ({ ...p, policyNumber: e.target.value }))}
                className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-cyan-300"
              />
            </label>
            <label className="text-xs font-medium text-slate-700">
              Patient name (optional override)
              <input
                value={form.patientName}
                onChange={(e) => setForm((p) => ({ ...p, patientName: e.target.value }))}
                className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-cyan-300"
              />
            </label>
            <label className="text-xs font-medium text-slate-700">
              Insurer
              <select
                value={form.insurerName}
                onChange={(e) => setForm((p) => ({ ...p, insurerName: e.target.value }))}
                className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-cyan-300"
              >
                <option>HDFC Ergo</option>
                <option>Star Health</option>
              </select>
            </label>
            <label className="text-xs font-medium text-slate-700 sm:col-span-2">
              Diagnosis
              <input
                value={form.diagnosis}
                onChange={(e) => setForm((p) => ({ ...p, diagnosis: e.target.value }))}
                placeholder="e.g. Acute ischemic stroke"
                className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-cyan-300"
              />
            </label>
            <label className="text-xs font-medium text-slate-700 sm:col-span-2">
              Planned treatment / procedure
              <input
                value={form.plannedProcedure}
                onChange={(e) => setForm((p) => ({ ...p, plannedProcedure: e.target.value }))}
                placeholder="e.g. Stroke unit admission + thrombolysis"
                className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-cyan-300"
              />
            </label>
          </div>
          <button
            type="button"
            onClick={() => void runAdvisor()}
            disabled={loading || !form.uhid.trim()}
            className="mt-4 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:from-cyan-500 hover:to-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Evaluating coverage..." : "Run coverage advisor"}
          </button>
          {error ? (
            <p className="mt-3 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-900">{error}</p>
          ) : null}
        </section>

        <section className="rounded-2xl border border-cyan-200 bg-cyan-50/70 p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-cyan-950">Coverage outlook</h2>
          <p className="mt-3 text-sm text-cyan-900">{summary.summary}</p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-cyan-900">
            {summary.nextSteps.map((step, idx) => (
              <li key={`${step}-${idx}`}>{step}</li>
            ))}
          </ul>
        </section>
      </div>

      <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-900">Detailed checks</h2>
        {checks.length === 0 ? (
          <p className="mt-3 text-sm text-slate-600">Run the advisor to view check-level evidence and failure reasons.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {checks.map((row) => (
              <li key={row.id} className="rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2">
                <p className="text-sm font-medium text-slate-900">
                  {row.question}{" "}
                  <span
                    className={
                      row.answer === "yes"
                        ? "rounded bg-emerald-100 px-1.5 py-0.5 text-xs font-semibold text-emerald-900"
                        : "rounded bg-rose-100 px-1.5 py-0.5 text-xs font-semibold text-rose-900"
                    }
                  >
                    {row.answer.toUpperCase()}
                  </span>
                </p>
                <p className="mt-1 text-xs text-slate-600">{row.source}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
