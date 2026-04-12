import Link from "next/link";
import { notFound } from "next/navigation";
import { getCaseById, resolveUserName } from "@/lib/mock-data";
import { SectionCard } from "@/components/section-card";
import { StatusBadge } from "@/components/status-badge";
import { CaseTimeline } from "@/components/case-timeline";
import { CaseActionBar } from "@/components/case-actions";
import { DOCUMENT_TYPE_LABELS } from "@/lib/status-labels";

function fmtDate(d: string) {
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date(d));
}

function fmtDateTime(iso: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

const DRAFT_STATUS: Record<string, string> = {
  DRAFT: "Draft",
  REVIEW_REQUESTED: "Review requested",
  APPROVED: "Approved",
};

export default async function CaseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = getCaseById(id);
  if (!c) notFound();

  const latestDraft = [...c.aiDrafts].sort((a, b) => b.version - a.version)[0];

  return (
    <div className="space-y-6">
      {c.demoAutomated && c.demoHospitalRecordId ? (
        <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-950">
          <strong>Demo automation:</strong> This package was generated from hospital ID{" "}
          <span className="font-mono">{c.demoHospitalRecordId}</span>. No real hospital system is connected — content is
          simulated for the prototype.
        </div>
      ) : null}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link href="/dashboard" className="text-sm font-medium text-sky-700 hover:underline">
            ← Prior authorizations
          </Link>
          <h1 className="mt-1 text-xl font-semibold text-slate-900">{c.patientName}</h1>
          <p className="text-sm text-slate-600">
            UHID {c.uhid} · {c.hospitalId}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={c.currentStatus} />
        </div>
      </div>

      <SectionCard title="Patient & case">
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt className="text-xs font-medium text-slate-500">Age / sex</dt>
            <dd className="text-sm text-slate-900">
              {c.age} · {c.sex}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Admitting / attending</dt>
            <dd className="text-sm text-slate-900">{c.doctorName}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Diagnosis</dt>
            <dd className="text-sm text-slate-900">{c.diagnosis}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Admission</dt>
            <dd className="text-sm text-slate-900">{fmtDate(c.admissionDate)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Discharge</dt>
            <dd className="text-sm text-slate-900">{c.dischargeDate ? fmtDate(c.dischargeDate) : "—"}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Insurer</dt>
            <dd className="text-sm text-slate-900">{c.insurerName}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Policy / auth no.</dt>
            <dd className="text-sm text-slate-900">{c.policyNumber ?? "—"}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs font-medium text-slate-500">Requested approval item</dt>
            <dd className="text-sm text-slate-900">{c.requestedItem ?? "—"}</dd>
          </div>
        </dl>
      </SectionCard>

      <SectionCard title="Actions" action={<CaseActionBar />}>
        <p className="text-sm text-slate-600">
          {c.demoAutomated
            ? "Demo flow already simulated final submission (see activity log for insurer reference)."
            : "External submission is manual in V1; buttons are wired next to activity log and status updates."}
        </p>
      </SectionCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title="Timeline">
          {c.timeline.length === 0 ? (
            <p className="text-sm text-slate-500">No timeline events yet.</p>
          ) : (
            <CaseTimeline events={c.timeline} />
          )}
        </SectionCard>

        <SectionCard title="Activity log">
          {c.activities.length === 0 ? (
            <p className="text-sm text-slate-500">No activity recorded.</p>
          ) : (
            <ul className="space-y-3 text-sm">
              {c.activities
                .slice()
                .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                .map((a) => (
                  <li key={a.id} className="border-b border-slate-100 pb-3 last:border-0">
                    <p className="text-xs text-slate-500">{fmtDateTime(a.createdAt)}</p>
                    <p className="font-medium text-slate-800">
                      {a.actionType.replace(/_/g, " ")} · {resolveUserName(a.userId)}
                    </p>
                    {a.oldValue && a.newValue ? (
                      <p className="mt-1 text-slate-600">
                        {a.oldValue} → {a.newValue}
                      </p>
                    ) : null}
                    {a.note ? <p className="mt-1 text-slate-600">{a.note}</p> : null}
                  </li>
                ))}
            </ul>
          )}
        </SectionCard>
      </div>

      <SectionCard title="Documents">
        {c.documents.length === 0 ? (
          <p className="text-sm text-slate-500">No documents uploaded. Use upload (Phase 1 modal) next.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {c.documents.map((d) => (
              <li key={d.id} className="flex flex-col gap-2 py-4 first:pt-0 lg:flex-row">
                <div className="lg:w-1/3">
                  <p className="text-sm font-medium text-slate-900">{d.fileName}</p>
                  <p className="text-xs text-slate-500">{DOCUMENT_TYPE_LABELS[d.documentType]}</p>
                  <p className="text-xs text-slate-400">{fmtDateTime(d.uploadedAt)}</p>
                </div>
                <div className="min-h-[120px] flex-1 rounded-md border border-slate-200 bg-slate-50 p-3 lg:w-2/3">
                  <p className="text-xs font-medium uppercase text-slate-500">Extracted text</p>
                  <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap text-xs text-slate-800">
                    {d.extractedText ?? "—"}
                  </pre>
                </div>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <SectionCard title="Structured fields (editable in Phase 2)">
        {c.structuredFields.length === 0 ? (
          <p className="text-sm text-slate-500">No extracted fields yet.</p>
        ) : (
          <dl className="space-y-3">
            {c.structuredFields.map((f) => (
              <div key={f.id} className="flex flex-col gap-1 border-b border-slate-100 pb-3 last:border-0 sm:flex-row sm:justify-between">
                <dt className="text-sm font-medium text-slate-700">{f.fieldName}</dt>
                <dd className="text-sm text-slate-900 sm:text-right">
                  {f.fieldValue}
                  {f.confidenceScore != null ? (
                    <span className="ml-2 text-xs text-slate-400">
                      ({Math.round(f.confidenceScore * 100)}% conf.)
                    </span>
                  ) : null}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </SectionCard>

      <SectionCard
        title="AI justification draft"
        action={
          latestDraft ? (
            <span className="text-xs text-slate-500">
              v{latestDraft.version} · {DRAFT_STATUS[latestDraft.status] ?? latestDraft.status}
            </span>
          ) : null
        }
      >
        {latestDraft ? (
          <div className="space-y-3">
            <pre className="max-h-[480px] overflow-auto whitespace-pre-wrap rounded-md border border-slate-200 bg-slate-50 p-4 text-sm text-slate-800">
              {latestDraft.content}
            </pre>
            <p className="text-xs text-slate-500">
              Regenerate, save, send for review, and approve will call APIs in Phase 2. Draft must stay editable
              before submission.
            </p>
          </div>
        ) : (
          <p className="text-sm text-slate-500">No AI draft yet — upload documents and generate (Phase 2).</p>
        )}
      </SectionCard>
    </div>
  );
}
