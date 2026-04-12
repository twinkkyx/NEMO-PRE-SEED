"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { PaPackageView } from "@/components/pa-package-view";
import { getPaDetailById, type PaSubmissionDetail } from "@/lib/pa-submission-storage";

export default function SubmittedPaDetailPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const [detail, setDetail] = useState<PaSubmissionDetail | null | undefined>(undefined);

  useEffect(() => {
    if (!id) {
      setDetail(null);
      return;
    }
    setDetail(getPaDetailById(id));
  }, [id]);

  if (detail === undefined) {
    return (
      <div className="p-6 text-sm text-slate-600">
        <Link href="/dashboard" className="text-sky-700 hover:underline">
          ← Dashboard
        </Link>
        <p className="mt-4">Loading…</p>
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="space-y-4 p-6">
        <Link href="/dashboard" className="text-sm font-medium text-sky-700 hover:underline">
          ← Back to dashboard
        </Link>
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          <p className="font-medium">Prior authorisation package not found</p>
          <p className="mt-1 text-amber-900/90">
            This row may be sample data, or the submission predates stored packages. Complete a new PA from the dashboard and use Submit to insurer to save a full form here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Link href="/dashboard" className="text-sm font-medium text-sky-700 hover:underline">
        ← Back to dashboard
      </Link>
      <PaPackageView d={detail} />
    </div>
  );
}
