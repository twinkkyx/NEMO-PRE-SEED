import Link from "next/link";

export default function AnalyticsPage() {
  return (
    <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center shadow-sm">
      <h1 className="text-lg font-semibold text-slate-900">Analytics</h1>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
        Phase 3: approval rate, denials by insurer/reason, turnaround time, team performance. Wire to{" "}
        <code className="rounded bg-slate-100 px-1">PatientCase</code> + activity timestamps.
      </p>
      <Link href="/dashboard" className="mt-4 inline-block text-sm font-medium text-sky-700 hover:underline">
        ← Dashboard
      </Link>
    </div>
  );
}
