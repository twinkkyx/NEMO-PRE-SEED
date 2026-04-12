"use client";

export function CaseActionBar() {
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        className="rounded-md bg-sky-700 px-3 py-2 text-sm font-medium text-white hover:bg-sky-800"
        onClick={() => alert("MVP: submit flow will POST status + package metadata.")}
      >
        Mark submitted (external)
      </button>
      <button
        type="button"
        className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
        onClick={() => alert("MVP: moves case to awaiting doctor review.")}
      >
        Send for doctor review
      </button>
      <button
        type="button"
        className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
        onClick={() => alert("MVP: status picker + activity log entry.")}
      >
        Update status
      </button>
    </div>
  );
}
