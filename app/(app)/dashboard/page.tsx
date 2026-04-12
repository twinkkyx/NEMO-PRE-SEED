"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type SubmittedCase = {
  id: string;
  patient: string;
  diagnosis: string;
  insurer: string;
  ref: string;
  submittedAt: string;
  status: "Awaiting response" | "Approved" | "Query raised" | "Rejected" | "Sent to insurer";
};

export default function DashboardPage() {
  const router = useRouter();
  const [submittedCases, setSubmittedCases] = useState<SubmittedCase[]>([
    {
      id: "PA2026123411",
      patient: "Ananya Mehta",
      diagnosis: "Appendicitis",
      insurer: "HDFC Ergo",
      ref: "PA2026123411",
      submittedAt: "12 Apr 2026, 10:22 am",
      status: "Awaiting response",
    },
    {
      id: "PA2026121089",
      patient: "R. Natarajan",
      diagnosis: "CABG",
      insurer: "Star Health",
      ref: "PA2026121089",
      submittedAt: "11 Apr 2026, 06:41 pm",
      status: "Approved",
    },
  ]);

  useEffect(() => {
    const saved = localStorage.getItem("nemoCases");
    if (!saved) return;
    try {
      const parsed = JSON.parse(saved) as SubmittedCase[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        setSubmittedCases((prev) => [...parsed, ...prev]);
      }
    } catch {
      // Ignore invalid local storage payloads.
    }
  }, []);

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">Pre-Authorization Cases</h1>
            <p className="text-sm text-slate-600">Past submitted PAs and fast new-case intake.</p>
          </div>
          <Link
            href="/cases/new"
            className="inline-flex rounded bg-sky-700 px-4 py-2 text-sm font-medium text-white"
          >
            Create New PA Case
          </Link>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">Past Submitted PAs</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="py-2">Patient</th>
                <th className="py-2">Diagnosis</th>
                <th className="py-2">Insurer</th>
                <th className="py-2">Reference</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {submittedCases.map((c) => (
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
                  className="cursor-pointer border-t border-slate-100 transition-colors hover:bg-slate-50 focus:bg-slate-50 focus:outline-none"
                >
                  <td className="py-2">{c.patient}</td>
                  <td className="py-2">{c.diagnosis}</td>
                  <td className="py-2">{c.insurer}</td>
                  <td className="py-2 font-mono text-xs">{c.ref}</td>
                  <td className="py-2">{c.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
