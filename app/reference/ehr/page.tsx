"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { MockEhrDirectory } from "@/components/mock-ehr-directory";
import { getAllMockEhrPatients } from "@/lib/mock-ehr/records";

export default function ReferenceEhrPage() {
  const patients = useMemo(() => getAllMockEhrPatients(), []);
  const [selectedUhid, setSelectedUhid] = useState(() => patients[0]?.uhid ?? "");

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Simulated hospital EHR</h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-600">
          Charts open in a <strong className="font-medium text-slate-800">simulated enterprise EHR</strong> layout (patient
          header, chart tabs, results grid, signed-note cards) inspired by common inpatient UIs. Under the hood they are the same
          mock records NeMo resolves by <span className="font-mono text-xs text-slate-800">UHID</span> or{" "}
          <span className="font-mono text-xs text-slate-800">MRN</span> on the PA desk.{" "}
          <Link href="/reference" className="text-violet-700 underline underline-offset-2">
            ← Reference home
          </Link>
        </p>
      </div>
      <MockEhrDirectory
        patients={patients}
        selectedUhid={selectedUhid}
        onSelect={(p) => setSelectedUhid(p.uhid)}
      />
    </div>
  );
}
