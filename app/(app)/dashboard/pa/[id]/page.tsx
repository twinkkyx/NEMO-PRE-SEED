"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { PaPackageView } from "@/components/pa-package-view";
import { loadNemoCaseRows, saveNemoCaseRows } from "@/lib/nemo-dashboard-cases";
import { getPaDetailById, savePaDetail } from "@/lib/pa-submission-storage";
import type { SessionUser } from "@/lib/types";

export default function SubmittedPaDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = typeof params.id === "string" ? params.id : "";
  const [me, setMe] = useState<SessionUser | null | undefined>(undefined);

  const detail = useMemo(() => (id ? getPaDetailById(id) : null), [id]);

  useEffect(() => {
    void fetch("/api/auth/me", { credentials: "include" })
      .then((r) => r.json() as Promise<{ user: SessionUser | null }>)
      .then((d) => setMe(d.user ?? null));
  }, []);

  const approveAndSendToInsurer = useCallback(() => {
    if (!id || !detail) return;
    const nextDetail = { ...detail, status: "Sent to insurer" };
    savePaDetail(nextDetail);
    const rows = loadNemoCaseRows();
    const existing = rows.find((r) => r.id === id);
    const base = existing ?? {
      id: detail.id,
      patient: detail.patient.name,
      diagnosis: detail.clinical.diagnosis,
      insurer: detail.insurerName,
      ref: detail.ref,
      submittedAt: detail.submittedAt,
      status: "Awaiting physician approval" as const,
      treatingPhysicianName: detail.treatingPhysicianName,
    };
    const nextRows = [{ ...base, status: "Sent to insurer" as const }, ...rows.filter((r) => r.id !== id)];
    saveNemoCaseRows(nextRows);
    router.push("/dashboard");
  }, [detail, id, router]);

  if (!detail) {
    return (
      <div className="space-y-4 p-6">
        <Link href="/dashboard" className="text-sm font-medium text-violet-700 hover:underline">
          ← Back to dashboard
        </Link>
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          <p className="font-medium">Prior authorisation package not found</p>
          <p className="mt-1 text-amber-900/90">
            This row may be sample data without a stored package, or the submission predates saved packets. As TPA, complete a
            new PA and use <strong>Send to treating physician</strong> to save the full form here.
          </p>
        </div>
      </div>
    );
  }

  const isDoctor = me?.role === "doctor";
  const canApprove = isDoctor && detail.status === "Awaiting physician approval";

  return (
    <div className="space-y-4">
      <Link href="/dashboard" className="text-sm font-medium text-violet-700 hover:underline">
        ← Back to dashboard
      </Link>

      {canApprove ? (
        <div className="rounded-xl border border-teal-200/90 bg-gradient-to-r from-teal-50/90 to-emerald-50/50 px-4 py-3 text-sm text-teal-950 shadow-sm">
          <p className="font-semibold text-teal-950">Physician sign-off</p>
          <p className="mt-1 text-xs leading-relaxed text-teal-900/90">
            The TPA desk filed this packet against your name on the chart. When the clinical story and attachments look right,
            approve to mark it ready for insurer / TPA submission.
          </p>
          <button
            type="button"
            onClick={approveAndSendToInsurer}
            className="mt-3 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-teal-500/20 hover:from-teal-500 hover:to-emerald-500"
          >
            Approve and release to insurer submission
          </button>
        </div>
      ) : null}

      <PaPackageView d={detail} />
    </div>
  );
}
