import Link from "next/link";
import type { CaseListRow } from "@/lib/types";
import { StatusBadge } from "@/components/status-badge";

function formatDt(iso: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

export function CasesTable({ rows }: { rows: CaseListRow[] }) {
  if (rows.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-600">
        No cases match your filters.
      </p>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
            <tr>
              <th className="px-4 py-3">Patient</th>
              <th className="px-4 py-3">Hospital / MRN ID</th>
              <th className="px-4 py-3">Diagnosis</th>
              <th className="px-4 py-3">Insurer</th>
              <th className="px-4 py-3">Doctor</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Updated</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr key={row.id} className="hover:bg-slate-50/80">
                <td className="px-4 py-3">
                  <Link href={`/cases/${row.id}`} className="font-medium text-sky-700 hover:underline">
                    {row.patientName}
                  </Link>
                </td>
                <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-700">
                  {row.patientHospitalId}
                </td>
                <td className="max-w-[200px] truncate px-4 py-3 text-slate-700" title={row.diagnosis}>
                  {row.diagnosis}
                </td>
                <td className="px-4 py-3 text-slate-700">{row.insurerName}</td>
                <td className="px-4 py-3 text-slate-700">{row.doctorName}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={row.currentStatus} />
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-600">{formatDt(row.updatedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
