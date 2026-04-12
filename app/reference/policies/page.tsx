"use client";

import Link from "next/link";
import { useState } from "react";
import { PolicyDatabankPanel } from "@/components/policy-databank-panel";
import type { PrototypeInsurer } from "@/lib/mock-ehr/merge-pa-form";

export default function ReferencePoliciesPage() {
  const [highlightInsurer, setHighlightInsurer] = useState<PrototypeInsurer>("Star Health");

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Insurer policy databank</h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-600">
          Star Health and HDFC Ergo booklet excerpts and threshold rows. During a PA run, NeMo ranks booklets and binds threshold
          clauses using the patient chart, selected insurer, diagnosis, and planned procedure — not a fixed list.{" "}
          <Link href="/reference" className="text-violet-700 underline underline-offset-2">
            ← Reference home
          </Link>
        </p>
      </div>
      <label className="flex flex-wrap items-center gap-2 text-sm text-slate-700">
        <span className="font-medium">Highlight column</span>
        <select
          value={highlightInsurer}
          onChange={(e) => setHighlightInsurer(e.target.value as PrototypeInsurer)}
          className="rounded-md border border-slate-200 bg-white px-2 py-1.5 text-sm outline-none focus:ring-2 focus:ring-violet-200"
        >
          <option value="Star Health">Star Health</option>
          <option value="HDFC Ergo">HDFC Ergo</option>
        </select>
      </label>
      <PolicyDatabankPanel highlightInsurer={highlightInsurer} />
    </div>
  );
}
