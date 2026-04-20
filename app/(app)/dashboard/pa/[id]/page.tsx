"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { PaPackageView } from "@/components/pa-package-view";
import { loadNemoCaseRows, saveNemoCaseRows } from "@/lib/nemo-dashboard-cases";
import { getPaDetailById, savePaDetail } from "@/lib/pa-submission-storage";
import { buildCoverageAdvisorSummary } from "@/lib/coverage-advisor";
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

  const approveAndSendToInsurer = useCallback(async () => {
    if (!id || !detail) return;
    let coverageSummary = detail.patientCoverageSummary;
    if (!coverageSummary) {
      try {
        const res = await fetch("/api/pa/eligibility", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            uhid: detail.patient.uhid,
            patientName: detail.patient.name,
            insurerName: detail.insurerName,
            diagnosis: detail.clinical.diagnosis,
            plannedProcedure: detail.treatment.plannedProcedure,
            reasonForPa: detail.treatment.reasonForAdmission,
            physicianJustification: detail.justificationLetter,
            policyNumber: detail.policyNumber,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            checks?: { id: string; question: string; answer: "yes" | "no"; source: string }[];
          };
          if (Array.isArray(data.checks)) {
            coverageSummary = buildCoverageAdvisorSummary(data.checks);
          }
        }
      } catch {
        // If coverage refresh fails, keep approval flow non-blocking.
      }
    }
    const nextDetail = { ...detail, status: "Forwarded to insurer", patientCoverageSummary: coverageSummary };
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
      status: "Ready for physician sign-off" as const,
      treatingPhysicianName: detail.treatingPhysicianName,
    };
    const nextRows = [{ ...base, status: "Forwarded to insurer" as const }, ...rows.filter((r) => r.id !== id)];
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
            This row may be sample data without a stored package, or the submission predates saved packets. As forwarding desk,
            complete a new PA and use <strong>Route for physician sign-off</strong> to save the full form here.
          </p>
        </div>
      </div>
    );
  }

  const isDoctor = me?.role === "doctor";
  const canApprove = isDoctor && detail.status === "Ready for physician sign-off";

  return (
    <div className="space-y-4">
      <Link href="/dashboard" className="text-sm font-medium text-violet-700 hover:underline">
        ← Back to dashboard
      </Link>

      {canApprove ? (
        <div className="rounded-xl border border-teal-200/90 bg-gradient-to-r from-teal-50/90 to-emerald-50/50 px-4 py-3 text-sm text-teal-950 shadow-sm">
          <p className="font-semibold text-teal-950">Physician sign-off</p>
          <p className="mt-1 text-xs leading-relaxed text-teal-900/90">
            The forwarding desk routed this packet against your chart. Confirm the clinical story and physician-authored
            justification, then approve for insurer submission.
          </p>
          <button
            type="button"
            onClick={approveAndSendToInsurer}
            className="mt-3 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-teal-500/20 hover:from-teal-500 hover:to-emerald-500"
          >
            Approve and forward to insurer
          </button>
        </div>
      ) : null}

      <PaPackageView d={detail} />
    </div>
  );
}
