"use client";

import { useEffect, useMemo, useState } from "react";
import {
  buildClinicalArtifactsView,
  type ClinicalArtifactsView,
  type MockClinicFile,
  type MockImagingReport,
  type MockLabReport,
  type MockPrescription,
} from "@/lib/mock-ehr/build-clinical-artifacts-view";
import {
  EhrAnimatedPortrait,
  EhrImagingKeyPhotoStrip,
  EhrMediaGalleryStrip,
} from "@/components/ehr-demo-animated-photos";
import { getProblemList } from "@/lib/mock-ehr/chart-problems";
import type { EhrPatient } from "@/lib/mock-ehr/types";

type EhrTab = "overview" | "laboratory" | "imaging" | "record" | "meds" | "problems";

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const TABS: { id: EhrTab; label: string; hint: string }[] = [
  { id: "overview", label: "Overview", hint: "Admission snapshot" },
  { id: "laboratory", label: "Laboratory", hint: "Signed lab reports" },
  { id: "imaging", label: "Imaging", hint: "Radiology narratives" },
  { id: "record", label: "Medical record", hint: "Clinic files & notes" },
  { id: "meds", label: "Rx & MAR", hint: "Prescriptions & administration" },
  { id: "problems", label: "Problems", hint: "Working problem list" },
];

function ReportLetterhead({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="border-b-2 border-slate-800 bg-white px-4 py-3 text-center">
      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-600">City General Hospital</p>
      <p className="mt-1 text-sm font-bold text-slate-900">{title}</p>
      <p className="mt-0.5 text-[11px] text-slate-600">{subtitle}</p>
      <p className="mt-2 text-[10px] text-slate-500">
        400 Mock Street · Metro City · CLIA ID 99MOCK0000 · This document is fictional demonstration data
      </p>
    </div>
  );
}

function PatientDemographicsBar({ p }: { p: EhrPatient }) {
  return (
    <div className="grid gap-1 border-b border-slate-300 bg-slate-50 px-3 py-2 text-[10px] text-slate-800 sm:grid-cols-2 lg:grid-cols-4">
      <div>
        <span className="text-slate-500">Patient </span>
        <span className="font-semibold">{p.name}</span>
      </div>
      <div>
        <span className="text-slate-500">MRN / FIN </span>
        <span className="font-mono">
          {p.mrn} / {p.uhid}
        </span>
      </div>
      <div>
        <span className="text-slate-500">Age / Sex </span>
        <span>
          {p.age} y / {p.sex}
        </span>
      </div>
      <div>
        <span className="text-slate-500">Location </span>
        <span>{p.ward}</span>
      </div>
    </div>
  );
}

function MockLabReportPage({ p, r }: { p: EhrPatient; r: MockLabReport }) {
  return (
    <div className="mb-4 overflow-hidden rounded-sm border border-slate-400 bg-white shadow-md print:shadow-none">
      <ReportLetterhead title="Laboratory report" subtitle="Final · verified result" />
      <PatientDemographicsBar p={p} />
      <div className="grid gap-1 border-b border-slate-200 px-3 py-2 text-[10px] text-slate-700 sm:grid-cols-2">
        <div>
          <span className="text-slate-500">Accession </span>
          <span className="font-mono font-semibold">{r.accession}</span>
        </div>
        <div>
          <span className="text-slate-500">Requisition / OC </span>
          <span className="font-mono font-semibold">{r.orderNumber}</span>
        </div>
        <div>
          <span className="text-slate-500">Priority </span>
          <span className={r.priority === "STAT" ? "font-bold text-amber-800" : "font-medium"}>{r.priority}</span>
        </div>
        <div>
          <span className="text-slate-500">Panel </span>
          <span className="font-semibold">{r.panelTitle}</span>
        </div>
        <div>
          <span className="text-slate-500">Collected </span>
          <span className="font-mono">{r.collectedAt}</span>
        </div>
        <div>
          <span className="text-slate-500">Received in lab </span>
          <span className="font-mono">{r.receivedInLabAt}</span>
        </div>
        <div>
          <span className="text-slate-500">Resulted </span>
          <span className="font-mono">{r.resultedAt}</span>
        </div>
        <div>
          <span className="text-slate-500">Pathologist of record </span>
          <span className="font-medium text-slate-900">{r.pathologistOfRecord}</span>
        </div>
        <div className="sm:col-span-2">
          <span className="text-slate-500">Ordering provider </span>
          {r.orderingProvider}
        </div>
        <div className="sm:col-span-2">
          <span className="text-slate-500">Collection site </span>
          <span>{r.collectedLocation}</span>
        </div>
        <div className="sm:col-span-2 text-slate-700">{r.clinicalInfo}</div>
        <div className="sm:col-span-2 text-slate-600">{r.specimen}</div>
        <div className="sm:col-span-2 text-slate-600">{r.performingLaboratory}</div>
      </div>
      <table className="w-full border-collapse text-[10px]">
        <thead>
          <tr className="border-y border-slate-800 bg-slate-100 text-left font-semibold uppercase tracking-wide text-slate-700">
            <th className="px-2 py-1.5">Code</th>
            <th className="px-2 py-1.5">Analyte</th>
            <th className="px-2 py-1.5">Result</th>
            <th className="px-2 py-1.5">Unit</th>
            <th className="px-2 py-1.5">Ref. interval</th>
            <th className="px-2 py-1.5">Flag</th>
          </tr>
        </thead>
        <tbody>
          {r.rows.map((row) => (
            <tr key={row.code + row.name} className="border-b border-slate-200">
              <td className="px-2 py-1.5 font-mono text-slate-600">{row.code}</td>
              <td className="px-2 py-1.5 font-medium text-slate-900">{row.name}</td>
              <td className="px-2 py-1.5 font-mono font-semibold text-slate-900">{row.result}</td>
              <td className="px-2 py-1.5 text-slate-600">{row.unit}</td>
              <td className="px-2 py-1.5 font-mono text-slate-600">{row.refInterval}</td>
              <td className="px-2 py-1.5">
                {row.flag ? (
                  <span
                    className={`rounded px-1 py-0.5 font-bold ${
                      row.flag === "H" ? "bg-rose-100 text-rose-800" : row.flag === "L" ? "bg-sky-100 text-sky-900" : "bg-amber-100 text-amber-900"
                    }`}
                  >
                    {row.flag}
                  </span>
                ) : (
                  <span className="text-slate-400">—</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="border-t border-slate-300 bg-slate-50 px-3 py-2 text-[10px] leading-relaxed text-slate-800">
        <p className="font-semibold uppercase text-slate-600">Interpretive comment</p>
        <p className="mt-1 whitespace-pre-wrap">{r.interpretiveComment}</p>
        <p className="mt-2 text-slate-600">{r.instrumentLine}</p>
        <p className="mt-1 text-slate-600">{r.methodSummary}</p>
        <p className="mt-1 font-medium text-slate-800">{r.verifiedBy}</p>
        <p className="mt-2 border-t border-slate-200 pt-2 text-[9px] text-slate-500">{r.regulatoryFootnote}</p>
      </div>
    </div>
  );
}

function MockImagingReportPage({ p, r }: { p: EhrPatient; r: MockImagingReport }) {
  return (
    <div className="mb-4 overflow-hidden rounded-sm border border-slate-400 bg-white shadow-md">
      <ReportLetterhead title="Diagnostic imaging report" subtitle={`${r.modality} · final report`} />
      <PatientDemographicsBar p={p} />
      <div className="border-b border-slate-200 px-3 py-2 text-[10px] text-slate-700">
        <div className="flex flex-wrap justify-between gap-2">
          <span>
            <span className="text-slate-500">Accession </span>
            <span className="font-mono font-semibold">{r.accession}</span>
          </span>
          <span>
            <span className="text-slate-500">Study </span>
            <span className="font-semibold">{r.studyTitle}</span>
          </span>
        </div>
        <p className="mt-1 font-mono text-[9px] leading-snug text-slate-600">{r.cptLabel}</p>
        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5">
          <span>
            <span className="text-slate-500">Performed </span>
            <span className="font-mono">{r.performedAt}</span>
          </span>
          <span>
            <span className="text-slate-500">Reported </span>
            <span className="font-mono">{r.reportedAt}</span>
          </span>
        </div>
        <div className="mt-1">
          <span className="text-slate-500">Referring physician </span>
          <span>{r.referringPhysician}</span>
        </div>
        <div className="mt-0.5">
          <span className="text-slate-500">Comparison </span>
          <span>{r.comparison}</span>
        </div>
      </div>
      <EhrImagingKeyPhotoStrip seed={r.id} modality={r.modality} />
      <div className="space-y-3 px-4 py-3 font-serif text-[12px] leading-relaxed text-slate-900">
        <section>
          <h4 className="text-[11px] font-bold uppercase tracking-wide text-slate-800">Clinical history</h4>
          <p className="mt-1">{r.clinicalHistory}</p>
        </section>
        <section>
          <h4 className="text-[11px] font-bold uppercase tracking-wide text-slate-800">Technique</h4>
          <p className="mt-1">{r.technique}</p>
        </section>
        <section>
          <h4 className="text-[11px] font-bold uppercase tracking-wide text-slate-800">Findings</h4>
          <p className="mt-1 whitespace-pre-wrap text-[11.5px] leading-relaxed">{r.findings}</p>
        </section>
        <section>
          <h4 className="text-[11px] font-bold uppercase tracking-wide text-slate-800">Impression</h4>
          <p className="mt-1 font-semibold">{r.impression}</p>
        </section>
        <p className="border-t border-slate-200 pt-2 text-[10px] text-slate-600">
          Dictated by {r.dictatedBy}. {r.electronicallySigned}
        </p>
        <p className="mt-1 text-[9px] text-slate-500">{r.addendumLine}</p>
      </div>
    </div>
  );
}

function MockClinicFilePreview({ f }: { f: MockClinicFile }) {
  return (
    <div className="min-h-[280px] rounded border border-slate-300 bg-white shadow-sm">
      <div className="border-b border-slate-200 bg-slate-100 px-3 py-2">
        <p className="text-[11px] font-semibold text-slate-900">{f.displayName}</p>
        <p className="text-[10px] text-slate-600">
          {f.docType} · {f.encounterType} · {f.authoredAt}
        </p>
        <p className="mt-1 text-[10px] text-emerald-900">{f.cosignerLine}</p>
        <p className="mt-0.5 font-mono text-[9px] text-slate-500">{f.attestationLine}</p>
      </div>
      <div className="space-y-4 p-4 font-serif text-[12.5px] leading-relaxed text-slate-900">
        {f.sections.map((s) => (
          <section key={s.heading}>
            <h4 className="border-b border-slate-200 pb-0.5 text-[11px] font-bold uppercase tracking-wide text-slate-800">
              {s.heading}
            </h4>
            <p className="mt-2 whitespace-pre-wrap">{s.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}

function MockPrescriptionScript({ rx }: { rx: MockPrescription }) {
  return (
    <div className="rounded border-2 border-slate-800 bg-[#fffef8] p-3 shadow-sm">
      <div className="flex justify-between border-b border-dashed border-slate-400 pb-2">
        <div>
          <p className="text-[10px] font-semibold uppercase text-slate-600">Prescription (mock)</p>
          <p className="font-mono text-xs font-bold text-slate-900">Rx # {rx.rxNumber}</p>
        </div>
        <div className="text-right text-[10px] text-slate-600">
          Written <span className="font-mono">{rx.writtenAt}</span>
        </div>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <div>
          <p className="text-[10px] uppercase text-slate-500">Brand</p>
          <p className="text-sm font-bold text-slate-900">{rx.medication}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase text-slate-500">Generic</p>
          <p className="text-sm text-slate-800">{rx.genericName}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase text-slate-500">Strength / form</p>
          <p className="text-[12px] font-medium text-slate-900">
            {rx.strength} · {rx.doseForm}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase text-slate-500">Route</p>
          <p className="text-[12px]">{rx.route}</p>
        </div>
      </div>
      <div className="mt-3 rounded border border-slate-200 bg-white px-2 py-2">
        <p className="text-[10px] font-semibold uppercase text-slate-500">Sig (patient directions)</p>
        <p className="mt-1 text-[12px] leading-snug text-slate-900">{rx.sigPatient}</p>
      </div>
      <div className="mt-2 rounded border border-slate-200 bg-white/80 px-2 py-1.5 text-[10px] text-slate-700">
        <span className="text-slate-500">Indication (problem-linked) </span>
        <span>{rx.indication}</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-4 text-[10px] text-slate-700">
        <span>
          Qty written <span className="font-mono font-semibold">{rx.quantityDispensed}</span>{" "}
          <span className="text-slate-500">{rx.dispenseUnit}</span>
        </span>
        <span>
          Days supply <span className="font-mono font-semibold">{rx.daysSupply}</span>
        </span>
        <span>
          Refills <span className="font-mono font-semibold">{rx.refillsAuthorized}</span>
        </span>
        <span>
          NDC <span className="font-mono font-semibold">{rx.ndc}</span>
        </span>
        <span className="rounded bg-emerald-50 px-1.5 font-medium text-emerald-900">{rx.status}</span>
      </div>
      <div className="mt-4 grid gap-2 border-t border-slate-300 pt-3 sm:grid-cols-2">
        <div>
          <p className="text-[10px] uppercase text-slate-500">Prescriber</p>
          <p className="text-[11px] font-semibold text-slate-900">{rx.prescriber}</p>
          <p className="font-mono text-[10px] text-slate-600">DEA {rx.deaDisplay}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase text-slate-500">Dispense as written to</p>
          <p className="text-[11px] font-medium text-slate-900">{rx.pharmacyName}</p>
          <p className="text-[10px] text-slate-600">{rx.pharmacyPhone}</p>
          <p className="mt-0.5 text-[9px] leading-snug text-slate-500">{rx.pharmacyAddress}</p>
        </div>
      </div>
    </div>
  );
}

function MarGrid({ rx }: { rx: MockPrescription[] }) {
  const slots = ["0800", "1200", "1600", "2000", "0000"];
  return (
    <div className="mt-4 overflow-x-auto rounded border border-slate-300 bg-white">
      <div className="border-b border-slate-200 bg-slate-100 px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-700">
        Medication administration record (inpatient) — mock
      </div>
      <table className="w-full min-w-[480px] border-collapse text-center text-[10px]">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
            <th className="border-r border-slate-200 px-2 py-1.5 text-left font-semibold text-slate-800">Medication</th>
            {slots.map((s) => (
              <th key={s} className="border-r border-slate-100 px-1 py-1.5 font-mono">
                {s}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rx.map((r, ri) => (
            <tr key={r.id} className="border-b border-slate-100">
              <td className="border-r border-slate-200 px-2 py-2 text-left text-[10px] font-medium text-slate-900">
                {r.medication} <span className="font-normal text-slate-500">{r.strength}</span>
              </td>
              {slots.map((s, si) => {
                const mark = (hashStr(r.id + s) + ri + si) % 3 !== 0;
                return (
                  <td key={s} className="border-r border-slate-50 px-1 py-2">
                    {mark ? (
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded border border-slate-400 bg-emerald-50 text-emerald-800">
                        ✓
                      </span>
                    ) : (
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded border border-dashed border-slate-200 text-slate-300">
                        —
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="border-t border-slate-100 bg-slate-50 px-2 py-1 text-[9px] text-slate-500">
        MAR tick marks are simulated for layout realism; they are not tied to documented administrations in this prototype.
      </p>
    </div>
  );
}

function groupFilesByFolder(files: MockClinicFile[]) {
  const order: MockClinicFile["folder"][] = ["Clinical", "Radiology", "Registration", "Administrative"];
  const map = new Map<MockClinicFile["folder"], MockClinicFile[]>();
  for (const f of files) {
    const arr = map.get(f.folder) ?? [];
    arr.push(f);
    map.set(f.folder, arr);
  }
  return order.flatMap((folder) => (map.get(folder)?.length ? [{ folder, items: map.get(folder)! }] : []));
}

export function SimulatedClinicalEhr({ patient: p }: { patient: EhrPatient }) {
  const [tab, setTab] = useState<EhrTab>("overview");
  const view = useMemo(() => buildClinicalArtifactsView(p), [p]);
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);

  useEffect(() => {
    queueMicrotask(() => {
      setSelectedFileId(null);
    });
  }, [p.uhid]);

  const activeFile = useMemo(() => {
    const id = selectedFileId ?? view.clinicFiles[0]?.id ?? null;
    return view.clinicFiles.find((f) => f.id === id) ?? null;
  }, [view.clinicFiles, selectedFileId]);

  const grouped = useMemo(() => groupFilesByFolder(view.clinicFiles), [view.clinicFiles]);

  return (
    <div className="overflow-hidden rounded-md border border-slate-400/80 bg-[#dfe3e8] text-[12.5px] leading-snug text-slate-900 shadow-sm">
      <div className="flex items-center justify-between gap-2 border-b border-slate-700 bg-[#0f2942] px-2 py-1.5 text-[11px] text-slate-200">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5">
          <span className="font-semibold tracking-tight text-white">City General Hospital</span>
          <span className="hidden text-slate-500 sm:inline">|</span>
          <span className="truncate text-slate-300">Hyperspace-style chart (simulation · fictional data)</span>
        </div>
        <span className="shrink-0 rounded bg-amber-600/90 px-1.5 py-0.5 text-[10px] font-semibold text-white">MOCK</span>
      </div>
      <p className="border-b border-slate-300 bg-amber-50/95 px-2 py-1 text-[10px] leading-snug text-amber-950">
        Fictional patient chart for product demonstration. Includes an animated patient figure (stylized man or woman) and
        PACS-style key-image demos — CSS only, not real photographs or PHI. Mock laboratory reports, radiology dictations,
        scanned documents, and prescription / MAR grids. Not connected to a live EHR and not Epic, Cerner, or athenahealth.
      </p>
      <div className="border-b border-slate-300 bg-white px-3 py-2">
        <div className="flex flex-wrap items-start gap-3">
          <EhrAnimatedPortrait seed={p.uhid} sex={p.sex} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0">
              <h2 className="text-lg font-semibold tracking-tight text-slate-900">{p.name}</h2>
              <span className="text-slate-600">
                {p.sex} · <span className="whitespace-nowrap">{p.age} y</span>
              </span>
            </div>
            <div className="mt-1 grid gap-x-4 gap-y-0.5 text-[11px] text-slate-700 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <span className="text-slate-500">MRN </span>
                <span className="font-mono font-medium">{p.mrn}</span>
              </div>
              <div>
                <span className="text-slate-500">Encounter / FIN </span>
                <span className="font-mono font-medium">{p.uhid}</span>
              </div>
              <div>
                <span className="text-slate-500">Location </span>
                <span>{p.ward}</span>
              </div>
              <div>
                <span className="text-slate-500">Admit </span>
                <span className="font-mono">{p.admissionDate}</span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-slate-500">Attending </span>
                <span>{p.attendingPhysician}</span>
              </div>
            </div>
          </div>
          <div className="grid shrink-0 gap-1 text-[10px] text-slate-600 sm:text-right">
            <div>
              <span className="text-slate-500">Allergies · </span>
              <span className="font-medium text-slate-800">NKDA</span>
            </div>
            <div>
              <span className="text-slate-500">Code · </span>
              <span className="font-medium text-slate-800">Full code</span>
            </div>
            <div>
              <span className="text-slate-500">Coverage · </span>
              <span className="font-medium text-slate-800">{p.insurerOnFile}</span>
            </div>
            <div className="font-mono text-[10px] text-slate-500">{p.policyNumberOnFile}</div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap border-b border-slate-300 bg-[#eef1f4]">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            title={t.hint}
            onClick={() => setTab(t.id)}
            className={`relative border-b-2 px-2 py-2 text-left text-[11px] font-medium transition-colors sm:px-3 ${
              tab === t.id
                ? "border-sky-700 bg-white text-sky-950"
                : "border-transparent text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex max-h-[min(82vh,920px)] min-h-[min(42vh,440px)] min-h-[300px] flex-col bg-[#e4e7ec] lg:flex-row">
        <aside className="border-b border-slate-300 bg-[#f7f8fa] lg:w-[190px] lg:shrink-0 lg:border-b-0 lg:border-r lg:border-slate-300">
          <div className="border-b border-slate-200 px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
            Chart activity
          </div>
          <ul className="space-y-1 p-2 text-[10px] text-slate-700">
            <li className="rounded border border-slate-200 bg-white px-2 py-1.5">
              <span className="text-slate-500">Lab reports</span>
              <div className="font-mono text-xs font-semibold text-slate-900">{view.labReports.length}</div>
            </li>
            <li className="rounded border border-slate-200 bg-white px-2 py-1.5">
              <span className="text-slate-500">Imaging reports</span>
              <div className="font-mono text-xs font-semibold text-slate-900">{view.imagingReports.length}</div>
            </li>
            <li className="rounded border border-slate-200 bg-white px-2 py-1.5">
              <span className="text-slate-500">Record files</span>
              <div className="font-mono text-xs font-semibold text-slate-900">{view.clinicFiles.length}</div>
            </li>
            <li className="rounded border border-slate-200 bg-white px-2 py-1.5">
              <span className="text-slate-500">Active Rx</span>
              <div className="font-mono text-xs font-semibold text-slate-900">{view.prescriptions.length}</div>
            </li>
            <li className="rounded border border-slate-200 bg-white px-2 py-1.5">
              <span className="text-slate-500">Conservative therapy</span>
              <div className="mt-0.5 font-semibold text-slate-800">{p.conservativeWeeksDocumented} wk</div>
            </li>
          </ul>
        </aside>

        <div className="min-h-0 flex-1 overflow-y-auto bg-[#e8eaee] p-2 sm:p-3">
          {tab === "overview" ? <OverviewTab p={p} view={view} /> : null}
          {tab === "laboratory" ? (
            <div className="space-y-1">
              <p className="mb-2 text-[11px] text-slate-600">
                Final verified chemistry and hematology reports: requisition metadata, specimen quality indices, LOINC-style
                codes, pathologist-of-record line, and multi-paragraph interpretive comments (fictional demonstration data).
              </p>
              {view.labReports.map((r) => (
                <MockLabReportPage key={r.id} p={p} r={r} />
              ))}
            </div>
          ) : null}
          {tab === "imaging" ? (
            <div className="space-y-1">
              {view.imagingReports.length === 0 ? (
                <div className="space-y-2">
                  <p className="rounded border border-slate-300 bg-white p-4 text-center text-sm text-slate-600">
                    No imaging studies on this chart. When USG, CT, MRI, echo, or angiography documents exist, radiology reports
                    and animated PACS-style key images appear below.
                  </p>
                  <div className="overflow-hidden rounded border border-dashed border-slate-400 bg-white">
                    <p className="border-b border-slate-100 bg-slate-50 px-2 py-1 text-[10px] text-slate-600">
                      Example animated key-image strip (not linked to an accession on this chart)
                    </p>
                    <EhrImagingKeyPhotoStrip seed={`demo-empty-${p.uhid}`} modality="Computed tomography" />
                  </div>
                </div>
              ) : (
                view.imagingReports.map((r) => <MockImagingReportPage key={r.id} p={p} r={r} />)
              )}
            </div>
          ) : null}
          {tab === "record" ? (
            <div className="flex min-h-[320px] flex-col gap-2 lg:flex-row">
              <div className="lg:w-[min(240px,100%)] lg:shrink-0">
                <EhrMediaGalleryStrip patientSeed={p.uhid} sex={p.sex} />
                <p className="mb-1 mt-2 text-[10px] font-semibold uppercase text-slate-500">Chart files</p>
                <div className="max-h-[520px] overflow-y-auto rounded border border-slate-300 bg-white">
                  {view.clinicFiles.length === 0 ? (
                    <p className="p-3 text-xs text-slate-500">No clinic files.</p>
                  ) : (
                    grouped.map(({ folder, items }) => (
                      <div key={folder}>
                        <div className="bg-slate-200 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-slate-700">
                          {folder}
                        </div>
                        <ul>
                          {items.map((f) => (
                            <li key={f.id} className="border-b border-slate-100">
                              <button
                                type="button"
                                onClick={() => setSelectedFileId(f.id)}
                                className={`w-full px-2 py-2 text-left text-[10px] leading-tight hover:bg-sky-50 ${
                                  activeFile?.id === f.id ? "bg-sky-100 font-medium text-sky-950" : "text-slate-800"
                                }`}
                              >
                                {f.displayName}
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))
                  )}
                </div>
              </div>
              <div className="min-w-0 flex-1">
                {activeFile ? (
                  <MockClinicFilePreview f={activeFile} />
                ) : (
                  <p className="text-sm text-slate-500">Select a file from the list.</p>
                )}
              </div>
            </div>
          ) : null}
          {tab === "meds" ? (
            <div className="space-y-3">
              <p className="text-[11px] text-slate-600">
                Prescription facsimiles and an inpatient MAR grid. Medications are mock-generated from chart context (same
                patient record NeMo reads).
              </p>
              <div className="grid gap-3 lg:grid-cols-2">
                {view.prescriptions.map((rx) => (
                  <MockPrescriptionScript key={rx.id} rx={rx} />
                ))}
              </div>
              <MarGrid rx={view.prescriptions} />
            </div>
          ) : null}
          {tab === "problems" ? <ProblemsTab p={p} /> : null}
        </div>
      </div>
    </div>
  );
}

function OverviewTab({ p, view }: { p: EhrPatient; view: ClinicalArtifactsView }) {
  return (
    <div className="space-y-3">
      <EhrMediaGalleryStrip patientSeed={p.uhid} sex={p.sex} />
      <section className="rounded border border-slate-300 bg-white p-3 shadow-sm">
        <h3 className="text-xs font-bold uppercase tracking-wide text-slate-800">Inpatient summary</h3>
        <p className="mt-2 text-[12px] leading-relaxed text-slate-800">
          {p.name} is admitted under {p.attendingPhysician} for management of{" "}
          <strong>{p.diagnoses.slice(0, 2).join("; ")}</strong>
          {p.diagnoses.length > 2 ? ` and ${p.diagnoses.length - 2} additional documented problems` : ""}. The chart contains{" "}
          <strong>{view.labReports.length}</strong> finalized laboratory report(s),{" "}
          <strong>{view.imagingReports.length}</strong> imaging report(s), <strong>{view.clinicFiles.length}</strong> on-file
          clinical or administrative documents, and <strong>{view.prescriptions.length}</strong> active prescription(s) with MAR
          tracking.
        </p>
        {p.encounterSummary ? (
          <div className="mt-3 border-t border-slate-200 pt-3">
            <h4 className="text-[10px] font-semibold uppercase tracking-wide text-slate-600">Encounter narrative</h4>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-700">{p.encounterSummary}</p>
          </div>
        ) : null}
        {p.heightCm != null || p.weightKg != null || p.bloodGroup || p.languagePreferred || p.codeStatus || p.patientClass ? (
          <div className="mt-3 border-t border-slate-200 pt-3">
            <h4 className="text-[10px] font-semibold uppercase tracking-wide text-slate-600">Clinical demographics</h4>
            <dl className="mt-2 grid gap-x-4 gap-y-1 text-[11px] text-slate-800 sm:grid-cols-2">
              {p.heightCm != null ? (
                <>
                  <dt className="text-slate-500">Height</dt>
                  <dd className="font-mono">{p.heightCm} cm</dd>
                </>
              ) : null}
              {p.weightKg != null ? (
                <>
                  <dt className="text-slate-500">Weight</dt>
                  <dd className="font-mono">{p.weightKg} kg</dd>
                </>
              ) : null}
              {p.heightCm != null && p.weightKg != null ? (
                <>
                  <dt className="text-slate-500">BMI</dt>
                  <dd className="font-mono">
                    {(p.weightKg / Math.pow(p.heightCm / 100, 2)).toFixed(1)} kg/m²
                  </dd>
                </>
              ) : null}
              {p.bloodGroup ? (
                <>
                  <dt className="text-slate-500">Blood group</dt>
                  <dd className="font-mono">{p.bloodGroup}</dd>
                </>
              ) : null}
              {p.languagePreferred ? (
                <>
                  <dt className="text-slate-500">Language</dt>
                  <dd>{p.languagePreferred}</dd>
                </>
              ) : null}
              {p.codeStatus ? (
                <>
                  <dt className="text-slate-500">Code status</dt>
                  <dd>{p.codeStatus}</dd>
                </>
              ) : null}
              {p.patientClass ? (
                <>
                  <dt className="text-slate-500">Patient class</dt>
                  <dd>{p.patientClass}</dd>
                </>
              ) : null}
              {p.primaryCarePhysician ? (
                <>
                  <dt className="text-slate-500">Primary care</dt>
                  <dd className="sm:col-span-1">{p.primaryCarePhysician}</dd>
                </>
              ) : null}
            </dl>
          </div>
        ) : null}
        {p.careTeam?.length ? (
          <div className="mt-3 border-t border-slate-200 pt-3">
            <h4 className="text-[10px] font-semibold uppercase tracking-wide text-slate-600">Care team</h4>
            <table className="mt-2 w-full text-left text-[11px] text-slate-800">
              <thead>
                <tr className="border-b border-slate-200 text-[10px] text-slate-500">
                  <th className="py-1 pr-2 font-medium">Role</th>
                  <th className="py-1 pr-2 font-medium">Name</th>
                  <th className="py-1 font-medium">Since</th>
                </tr>
              </thead>
              <tbody>
                {p.careTeam.map((m, i) => (
                  <tr key={`${m.role}-${i}`} className="border-b border-slate-100">
                    <td className="py-1.5 pr-2">{m.role}</td>
                    <td className="py-1.5 pr-2 font-medium">{m.name}</td>
                    <td className="py-1.5 font-mono text-slate-600">{m.since ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        {p.familyHistory?.length ? (
          <div className="mt-3 border-t border-slate-200 pt-3">
            <h4 className="text-[10px] font-semibold uppercase tracking-wide text-slate-600">Family history</h4>
            <ul className="mt-1 list-inside list-disc text-[11px] leading-relaxed text-slate-700">
              {p.familyHistory.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        ) : null}
        {p.socialHistory ? (
          <div className="mt-3 border-t border-slate-200 pt-3">
            <h4 className="text-[10px] font-semibold uppercase tracking-wide text-slate-600">Social history</h4>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-700">{p.socialHistory}</p>
          </div>
        ) : null}
        {p.immunizations?.length ? (
          <div className="mt-3 border-t border-slate-200 pt-3">
            <h4 className="text-[10px] font-semibold uppercase tracking-wide text-slate-600">Immunizations (reported)</h4>
            <ul className="mt-1 list-inside list-disc text-[11px] leading-relaxed text-slate-700">
              {p.immunizations.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        ) : null}
        {p.allergies?.length ? (
          <p className="mt-2 rounded border border-amber-200 bg-amber-50 px-2 py-1.5 text-[11px] text-amber-950">
            <span className="font-semibold">Allergies: </span>
            {p.allergies.join("; ")}
          </p>
        ) : null}
        {p.pastMedicalHistory?.length ? (
          <div className="mt-3 border-t border-slate-200 pt-3">
            <h4 className="text-[10px] font-semibold uppercase tracking-wide text-slate-600">Past medical history</h4>
            <ul className="mt-1 list-inside list-disc text-[11px] leading-relaxed text-slate-700">
              {p.pastMedicalHistory.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>
      {p.vitals?.length ? (
        <section className="rounded border border-slate-300 bg-white p-3 shadow-sm">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-800">Vital signs (flow)</h3>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[420px] text-left text-[10px] text-slate-800">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-1 pr-2 font-medium">Time</th>
                  <th className="py-1 pr-2 font-medium">BP</th>
                  <th className="py-1 pr-2 font-medium">HR</th>
                  <th className="py-1 pr-2 font-medium">SpO₂</th>
                  <th className="py-1 pr-2 font-medium">Temp °C</th>
                  <th className="py-1 font-medium">RR</th>
                </tr>
              </thead>
              <tbody>
                {p.vitals.map((v, i) => (
                  <tr key={`${v.at}-${i}`} className="border-b border-slate-100">
                    <td className="py-1.5 pr-2 font-mono text-slate-600">{v.at}</td>
                    <td className="py-1.5 pr-2">{v.bp ?? "—"}</td>
                    <td className="py-1.5 pr-2">{v.hr ?? "—"}</td>
                    <td className="py-1.5 pr-2">{v.spo2 != null ? `${v.spo2}%` : "—"}</td>
                    <td className="py-1.5 pr-2">{v.tempC ?? "—"}</td>
                    <td className="py-1.5">{v.rr ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
      {p.orders?.length ? (
        <section className="rounded border border-slate-300 bg-white p-3 shadow-sm">
          <h3 className="text-xs font-bold uppercase tracking-wide text-slate-800">Active orders (subset)</h3>
          <ul className="mt-2 space-y-1 text-[11px] text-slate-800">
            {p.orders.map((o, i) => (
              <li key={`${o.text}-${i}`} className="flex flex-wrap gap-x-2 border-b border-slate-50 pb-1 last:border-0">
                <span className="font-medium">{o.text}</span>
                <span className="font-mono text-slate-500">{o.orderedAt}</span>
                {o.status ? <span className="text-slate-600">· {o.status}</span> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function ProblemsTab({ p }: { p: EhrPatient }) {
  const rows = getProblemList(p);
  return (
    <div className="rounded border border-slate-300 bg-white shadow-sm">
      <table className="w-full text-left text-[11px]">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-100 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
            <th className="px-2 py-1.5">#</th>
            <th className="px-2 py-1.5">ICD-10-CM</th>
            <th className="px-2 py-1.5">Problem (display name)</th>
            <th className="px-2 py-1.5">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={`${row.icd10}-${i}`} className="border-b border-slate-100">
              <td className="px-2 py-2 font-mono text-slate-500">{i + 1}</td>
              <td className="px-2 py-2 font-mono font-semibold text-slate-900">{row.icd10}</td>
              <td className="px-2 py-2 font-medium text-slate-900">{row.description}</td>
              <td className="px-2 py-2 text-slate-600">
                {row.clinicalStatus ?? "Active · documented this encounter"}
                {row.recordedDate ? (
                  <span className="mt-0.5 block font-mono text-[10px] text-slate-500">Recorded {row.recordedDate}</span>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="border-t border-slate-100 bg-slate-50 px-2 py-1.5 text-[10px] text-slate-500">
        ICD-10-CM values are mock-assigned for this simulator (rule-based / studio text), not certified coding output.
      </p>
    </div>
  );
}
