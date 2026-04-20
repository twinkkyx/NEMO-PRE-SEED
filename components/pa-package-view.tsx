import type { PaSubmissionDetail } from "@/lib/pa-submission-storage";

function FormRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-b border-slate-200 py-2 sm:grid sm:grid-cols-3 sm:gap-3">
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-sm text-slate-900 sm:col-span-2">{value || "—"}</dd>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white">
      <h2 className="border-b border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-900">{title}</h2>
      <dl className="px-4 pb-2">{children}</dl>
    </section>
  );
}

export function PaPackageView({ d }: { d: PaSubmissionDetail }) {
  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="rounded-lg border-2 border-slate-800 bg-white p-6 shadow-sm">
        <div className="border-b-2 border-slate-800 pb-3 text-center">
          <h1 className="text-lg font-bold text-slate-900">Pre-Authorisation / Cashless Hospitalisation Request</h1>
          <p className="mt-1 text-xs text-slate-600">
            Physician-authored clinical package with forwarding metadata for insurer TPAs
          </p>
        </div>
        <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          <p>
            <span className="text-slate-500">PA reference:</span>{" "}
            <span className="font-mono font-medium">{d.ref}</span>
          </p>
          <p>
            <span className="text-slate-500">Prepared / routed:</span> {d.submittedAt}
          </p>
          <p>
            <span className="text-slate-500">Insurer:</span> {d.insurerName}
          </p>
          <p>
            <span className="text-slate-500">Forwarding channel (insurer TPA):</span> {d.tpaName}
          </p>
          <p className="sm:col-span-2">
            <span className="text-slate-500">Status:</span> <span className="font-medium text-slate-900">{d.status}</span>
          </p>
          {d.treatingPhysicianName ? (
            <p className="sm:col-span-2">
              <span className="text-slate-500">Treating physician (chart):</span>{" "}
              <span className="font-medium text-slate-900">{d.treatingPhysicianName}</span>
            </p>
          ) : null}
        </div>
      </div>

      <Section title="1. Patient particulars">
        <FormRow label="Patient name" value={d.patient.name} />
        <FormRow label="Age / gender" value={`${d.patient.age} / ${d.patient.gender}`} />
        <FormRow label="UHID / hospital ID" value={d.patient.uhid} />
      </Section>

      <Section title="2. Policy & coverage">
        <FormRow label="Policy number" value={d.policyNumber} />
        <FormRow label="Insurer" value={d.insurerName} />
        <FormRow label="TPA" value={d.tpaName} />
      </Section>

      {d.patientCoverageSummary ? (
        <section className="rounded-lg border border-cyan-200 bg-cyan-50/60">
          <h2 className="border-b border-cyan-200 bg-cyan-100/70 px-4 py-2 text-sm font-semibold text-cyan-950">
            2A. Patient coverage guidance (for billing transparency)
          </h2>
          <div className="space-y-3 px-4 py-3 text-sm text-cyan-950">
            <p>
              <span className="font-semibold">Coverage outlook:</span>{" "}
              {d.patientCoverageSummary.decision === "likely_covered"
                ? "Likely covered"
                : d.patientCoverageSummary.decision === "partial_or_uncertain"
                  ? "Partial / uncertain"
                  : "Not covered or high-risk"}
            </p>
            <p>{d.patientCoverageSummary.summary}</p>
            {d.patientCoverageSummary.nextSteps.length > 0 ? (
              <ul className="list-disc space-y-1 pl-5">
                {d.patientCoverageSummary.nextSteps.map((step, idx) => (
                  <li key={`${step}-${idx}`}>{step}</li>
                ))}
              </ul>
            ) : null}
          </div>
        </section>
      ) : null}

      <Section title="3. Hospital details">
        <FormRow label="Hospital name" value={d.hospital.name} />
        <FormRow label="Address" value={d.hospital.address} />
        <FormRow label="Phone" value={d.hospital.phone} />
      </Section>

      <Section title="4. Admission & stay">
        <FormRow label="Admission type" value={d.admission.type} />
        <FormRow label="Date of admission (proposed)" value={d.admission.date} />
        <FormRow label="Expected length of stay" value={d.admission.expectedDays} />
        <FormRow label="Room category requested" value={d.admission.roomCategory} />
      </Section>

      <Section title="5. Clinical information">
        <FormRow label="Provisional diagnosis" value={d.clinical.diagnosis} />
        <FormRow label="ICD-10 code" value={d.clinical.icd10} />
        <FormRow label="Presenting complaints" value={d.clinical.presentingComplaints} />
        <FormRow label="Duration of ailment" value={d.clinical.durationOfAilment} />
        <FormRow label="Relevant clinical findings" value={d.clinical.relevantFindings} />
        <FormRow label="Past history (relevant)" value={d.clinical.pastHistory} />
      </Section>

      <Section title="6. Treatment & procedure">
        <FormRow label="Line of treatment" value={d.treatment.lineOfTreatment} />
        <FormRow label="Proposed procedure / intervention" value={d.treatment.plannedProcedure} />
        <FormRow label="Reason for hospitalisation / PA" value={d.treatment.reasonForAdmission} />
      </Section>

      <Section title="7. Estimated cost break-up (indicative)">
        <FormRow label="Room rent" value={d.costEstimate.roomRent} />
        <FormRow label="Nursing" value={d.costEstimate.nursing} />
        <FormRow label="ICU" value={d.costEstimate.icu} />
        <FormRow label="OT / procedure" value={d.costEstimate.ot} />
        <FormRow label="Professional fees" value={d.costEstimate.professionalFees} />
        <FormRow label="Investigations" value={d.costEstimate.investigations} />
        <FormRow label="Pharmacy / consumables" value={d.costEstimate.pharmacyConsumables} />
        <FormRow label="Implants" value={d.costEstimate.implants} />
        <div className="border-b border-slate-200 py-2 sm:grid sm:grid-cols-3 sm:gap-3">
          <dt className="text-xs font-medium uppercase tracking-wide text-slate-900">Total (estimate)</dt>
          <dd className="mt-0.5 text-sm font-semibold text-slate-900 sm:col-span-2">{d.costEstimate.total}</dd>
        </div>
      </Section>

      <Section title="8. Attachments checklist (forwarding desk)">
        <ul className="divide-y divide-slate-100">
          {d.attachmentsChecklist.map((a) => (
            <li key={a.label} className="py-2 text-sm">
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-800">{a.label}</span>
                <span className={a.included ? "text-emerald-700" : "text-amber-700"}>{a.included ? "Included" : "Pending"}</span>
              </div>
              {a.files.length > 0 ? (
                <ul className="mt-1 space-y-1 text-xs text-slate-600">
                  {a.files.map((f) => (
                    <li key={`${a.label}-${f.name}-${f.uploadedAt}`}>
                      {f.name} · {(f.sizeBytes / 1024).toFixed(1)} KB · {new Date(f.uploadedAt).toLocaleString("en-IN")}
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      </Section>

      <section className="rounded-lg border border-slate-200 bg-white">
        <h2 className="border-b border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-900">
          9. Physician clinical justification letter
        </h2>
        <pre className="max-h-[480px] overflow-auto whitespace-pre-wrap p-4 text-sm leading-relaxed text-slate-800">
          {d.justificationLetter}
        </pre>
      </section>
    </div>
  );
}
