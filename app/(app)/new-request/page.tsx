"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ClinicalDocument } from "@/components/ClinicalDocument";
import { RiskFlagCard } from "@/components/RiskFlagCard";
import {
  SIMULATED_JUSTIFICATION_DRAFT,
  SIMULATED_APPEAL_DRAFT,
  SIMULATED_PATIENT,
  SIMULATED_RISK_FLAGS,
  type TpaName,
} from "@/data/simulated-outputs";

type FlowStage = "input" | "processing" | "review";

const PROCESSING_LINES = [
  "Patient history extracted",
  "Checking Medi Assist criteria for Natalizumab...",
  "Drafting clinical justification...",
  "2 risk flags identified",
];

const ICD_OPTIONS = [
  "G35 - Multiple Sclerosis",
  "G40.9 - Epilepsy, unspecified",
  "G43.7 - Chronic migraine without aura",
  "G20 - Parkinson disease",
];

const INSURER_OPTIONS: TpaName[] = ["Medi Assist", "Paramount", "Vipul Medcorp", "Star Health", "CGHS"];

export default function NewRequestPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isAppealMode = searchParams.get("mode") === "appeal";
  const preResolvedFlags = Object.fromEntries(SIMULATED_RISK_FLAGS.map((flag) => [flag.id, true]));
  const [stage, setStage] = useState<FlowStage>(isAppealMode ? "review" : "input");
  const [visibleProcessingLines, setVisibleProcessingLines] = useState(0);
  const [documentText, setDocumentText] = useState(isAppealMode ? SIMULATED_APPEAL_DRAFT : SIMULATED_JUSTIFICATION_DRAFT);
  const [resolvedFlags, setResolvedFlags] = useState<Record<string, boolean>>(isAppealMode ? preResolvedFlags : {});
  const [patientName, setPatientName] = useState(SIMULATED_PATIENT.name);
  const [age, setAge] = useState(String(SIMULATED_PATIENT.age));
  const [gender, setGender] = useState(SIMULATED_PATIENT.gender);
  const [diagnosis, setDiagnosis] = useState(`${SIMULATED_PATIENT.diagnosisCode} - ${SIMULATED_PATIENT.diagnosisLabel}`);
  const [requestedTreatment, setRequestedTreatment] = useState(SIMULATED_PATIENT.requestedTreatment);
  const [insurerName, setInsurerName] = useState<TpaName>(SIMULATED_PATIENT.insurerName);
  const [policyNumber, setPolicyNumber] = useState(SIMULATED_PATIENT.policyNumber);

  const highRiskFlags = useMemo(
    () => SIMULATED_RISK_FLAGS.filter((flag) => flag.severity === "high"),
    [],
  );
  const allResolved = SIMULATED_RISK_FLAGS.every((flag) => resolvedFlags[flag.id]);
  const highRiskResolved = highRiskFlags.every((flag) => resolvedFlags[flag.id]);

  function runAnalysis() {
    setStage("processing");
    setVisibleProcessingLines(0);
    PROCESSING_LINES.forEach((_, index) => {
      window.setTimeout(() => {
        setVisibleProcessingLines(index + 1);
      }, (index + 1) * 700);
    });
    window.setTimeout(() => {
      setStage("review");
    }, 3200);
  }

  function handleResolveFlag(flagId: string) {
    const flag = SIMULATED_RISK_FLAGS.find((entry) => entry.id === flagId);
    setResolvedFlags((prev) => ({ ...prev, [flagId]: true }));
    if (flag?.suggestedAddition && !documentText.includes(flag.suggestedAddition)) {
      setDocumentText((prev) => `${prev}\n\n${flag.suggestedAddition}`);
    }
  }

  function handleSubmit() {
    router.push("/active-cases");
  }

  if (stage === "processing") {
    return (
      <div className="mx-auto max-w-4xl rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-xl font-semibold text-[#0A1628]">NeMo Processing</h1>
        <p className="mt-2 text-sm text-slate-600">
          Building a TPA-calibrated clinical justification for {insurerName}.
        </p>
        <div className="mt-6 space-y-3">
          {PROCESSING_LINES.slice(0, visibleProcessingLines).map((line, index) => (
            <p key={line} className="text-sm text-slate-800">
              {index < 3 ? "Done:" : "Flag:"} {line}
            </p>
          ))}
        </div>
      </div>
    );
  }

  if (stage === "review") {
    const currentConfidence = allResolved ? 94 : 78;
    return (
      <div className="space-y-5">
        <header className="rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
          <h1 className="text-xl font-semibold text-[#0A1628]">AI Draft + Risk Flag Review</h1>
          <p className="mt-1 text-sm text-slate-600">
            Review NeMo&apos;s draft and resolve insurer-specific risks before submission.
          </p>
        </header>

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <ClinicalDocument initialText={documentText} onChange={setDocumentText} />
          <section className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <header>
              <h2 className="text-base font-semibold text-slate-900">2 items need your attention before submission</h2>
              <p className="mt-1 text-xs text-slate-600">
                NeMo identified these based on {insurerName}&apos;s rejection patterns for Natalizumab requests.
              </p>
            </header>

            {SIMULATED_RISK_FLAGS.map((flag) => (
              <RiskFlagCard
                key={flag.id}
                flag={flag}
                resolved={Boolean(resolvedFlags[flag.id])}
                onResolve={() => handleResolveFlag(flag.id)}
                onDismiss={flag.severity === "medium" ? () => handleResolveFlag(flag.id) : undefined}
              />
            ))}

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-slate-500">Submission Risk Score</p>
              <p className="mt-2 text-sm font-semibold text-slate-900">
                Submission Confidence: 78% -&gt; {currentConfidence}%
              </p>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-[#2563EB] transition-all duration-500"
                  style={{ width: `${currentConfidence}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={!highRiskResolved}
              className="w-full rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              Approve &amp; Submit
            </button>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <header className="rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <h1 className="text-xl font-semibold text-[#0A1628]">New PA Request</h1>
        <p className="mt-1 text-sm text-slate-600">Enter patient and treatment details, then run NeMo analysis.</p>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-900">Step 1 - Patient &amp; Case Input</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="text-sm text-slate-700">
            Patient Name
            <input
              value={patientName}
              onChange={(event) => setPatientName(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="text-sm text-slate-700">
            Age
            <input
              value={age}
              onChange={(event) => setAge(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="text-sm text-slate-700">
            Gender
            <input
              value={gender}
              onChange={(event) => setGender(event.target.value as typeof gender)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="text-sm text-slate-700">
            Diagnosis (ICD-10)
            <select
              value={diagnosis}
              onChange={(event) => setDiagnosis(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {ICD_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-slate-700">
            Procedure / Drug Requested
            <input
              value={requestedTreatment}
              onChange={(event) => setRequestedTreatment(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="text-sm text-slate-700">
            Insurer Name
            <select
              value={insurerName}
              onChange={(event) => setInsurerName(event.target.value as TpaName)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {INSURER_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-slate-700">
            Policy Number
            <input
              value={policyNumber}
              onChange={(event) => setPolicyNumber(event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </label>
          <label className="text-sm text-slate-700">
            Treating Physician
            <input
              value={SIMULATED_PATIENT.treatingPhysician}
              disabled
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm text-slate-600"
            />
          </label>
        </div>
        <button
          type="button"
          onClick={runAnalysis}
          className="mt-5 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-600"
        >
          Run NeMo Analysis
        </button>
      </section>
    </div>
  );
}
