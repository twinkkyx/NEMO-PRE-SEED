"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PaPackageView } from "@/components/pa-package-view";
import {
  buildPaSubmissionDetail,
  PA_ATTACHMENT_LABELS,
  savePaDetail,
  type PaPhysicalAttachment,
} from "@/lib/pa-submission-storage";
import type { NemoCaseListRow } from "@/lib/nemo-dashboard-cases";
import {
  getPolicyBank,
  policyReadingLinesFromBankEntry,
  selectBoundThresholdRows,
  type PolicyDatabankEntry,
} from "@/lib/insurance-engine/policy-databank";
import type { PolicyThresholdRow } from "@/lib/insurance-engine/policy-row-types";
import { analyzeHdfcMedicalNecessityNarrative } from "@/lib/insurance-engine/hdfc-medical-necessity-narrative";
import { buildExtractionFromChart } from "@/lib/nemo-extraction-from-chart";
import { buildDynamicPaProfile } from "@/lib/nemo-dynamic-extraction";
import { buildCoverageAdvisorSummary } from "@/lib/coverage-advisor";
import { getProblemList, problemListClinicalString } from "@/lib/mock-ehr/chart-problems";
import {
  defaultTpaForInsurer,
  mergeEhrIntoPaFormSlice,
  type PrototypeInsurer,
} from "@/lib/mock-ehr/merge-pa-form";
import type { EhrPatient } from "@/lib/mock-ehr/types";

type FormState = {
  patientName: string;
  age: string;
  gender: string;
  uhid: string;
  diagnosis: string;
  reasonForPa: string;
  insurerName: PrototypeInsurer;
  policyNumber: string;
  tpaName: string;
  plannedProcedure: string;
};

type NoFailureGuide = {
  what: string;
  why: string;
  how: string;
  toFix: string;
};

type YesEvidenceGuide = {
  /** Fields / documents NeMo actually read for this pass. */
  collected: string;
  /** Rule id, comparisons, and transforms applied. */
  method: string;
  /** Physical or logical store (mock EHR, PA form, in-memory rules, etc.). */
  resides: string;
};

type Requirement = {
  id: string;
  question: string;
  answer: "yes" | "no";
  source: string;
  stage: "entering" | "question" | "loading" | "answered";
  /** Present while answer is no: shown when user expands the row. Cleared after remediate upload. */
  failureGuide?: NoFailureGuide;
  /** Present when answer is yes: evidence of what was read, how, and where it lives. */
  yesEvidence?: YesEvidenceGuide;
};
type AgentActivity = {
  id: string;
  title: string;
  summary: string;
  details: string[];
  stage: "entering" | "active" | "done";
  /** Detail line indices to highlight as unusual (yellow). */
  unusualDetailIndices?: number[];
  /** Stronger issue: show Review badge when done; click reveals discrepancy copy. */
  policyConcern?: { title: string; discrepancy: string };
};

type PolicyReadingRoll = {
  details: string[];
  unusualDetailIndices: number[];
  policyConcern: { title: string; discrepancy: string } | null;
};

/** Only name + hospital ID are collected up front; NeMo fills the rest from the embedded EHR on Continue. */
const DEFAULT_FORM: FormState = {
  patientName: "",
  age: "",
  gender: "",
  uhid: "",
  diagnosis: "",
  reasonForPa: "",
  insurerName: "Star Health",
  policyNumber: "",
  tpaName: "MediAssist",
  plannedProcedure: "",
};

/** Full extracted case preview after Activate Agent (ms). */
const PREVIEW_EXTRACTED_CASE_MS = 3200;
const EXTRACTION_REVIEW_STEP_MS = 9800;
const RELEVANT_DETAILS_HOLD_MS = 1800;

function coerceInsurerName(raw: string): FormState["insurerName"] {
  const t = raw.trim().toLowerCase();
  if (t.includes("hdfc")) return "HDFC Ergo";
  return "Star Health";
}

const FIELD_LABELS: Record<keyof FormState, string> = {
  patientName: "Patient name (as you will type it)",
  age: "Age",
  gender: "Gender",
  uhid: "Hospital ID (UHID or MRN)",
  diagnosis: "Diagnosis",
  reasonForPa: "Reason for PA",
  insurerName: "Insurer Name",
  policyNumber: "Policy Number",
  tpaName: "TPA Name",
  plannedProcedure: "Planned Procedure",
};

const EXTRACTED_FIELD_ORDER: (keyof FormState)[] = [
  "patientName",
  "age",
  "gender",
  "uhid",
  "diagnosis",
  "plannedProcedure",
  "reasonForPa",
  "insurerName",
  "policyNumber",
  "tpaName",
];

function normalizePersonName(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

/** Clinical justification body varies by documented diagnosis and chart evidence. */
function buildJustificationLetter(form: FormState, icd10: string, chart: EhrPatient | null, requirements: Requirement[]): string {
  const dx = form.diagnosis.toLowerCase();
  const proc = form.plannedProcedure;
  const patient = form.patientName;
  const ins = coerceInsurerName(form.insurerName);
  const concernLines = requirements
    .filter((r) => r.answer === "no")
    .slice(0, 4)
    .map((r) => `- ${r.question}`);
  const docs = chart?.documents ?? [];
  const latestDocs = [...docs]
    .sort((a, b) => (a.effectiveDate < b.effectiveDate ? 1 : -1))
    .slice(0, 5)
    .map((d) => `${d.kind} (${d.effectiveDate}): ${d.title}`);
  const latestLabs = [...(chart?.labs ?? [])]
    .sort((a, b) => (a.collectedAt < b.collectedAt ? 1 : -1))
    .slice(0, 3)
    .map((l) => `${l.panel} (${l.collectedAt})`);
  const signedNotes = (chart?.specialistNotes ?? [])
    .filter((n) => n.signed)
    .slice(0, 3)
    .map((n) => `${n.specialty} (${n.dated})`);
  const tumorSignals = docs.filter((d) => /(biopsy|pathology|histolog|cytolog|tumou?r|neoplasm|metasta)/i.test(`${d.title} ${d.summary}`));
  const evidenceBlock = [
    latestDocs.length ? `Documents reviewed: ${latestDocs.join("; ")}.` : "",
    latestLabs.length ? `Laboratory trend referenced: ${latestLabs.join("; ")}.` : "",
    signedNotes.length ? `Signed specialist opinions on file: ${signedNotes.join("; ")}.` : "",
  ]
    .filter(Boolean)
    .join("\n");
  const unresolvedBlock = concernLines.length
    ? `Open concerns from eligibility replay (to be addressed in submission notes):\n${concernLines.join("\n")}\n`
    : "";
  const patientContextLine = chart
    ? `Patient context: ${chart.name} (${chart.age}y/${chart.sex}), UHID ${chart.uhid}, admitted ${chart.admissionDate} in ${chart.ward}, attending ${chart.attendingPhysician}.`
    : `Patient context: ${patient}, UHID ${form.uhid}.`;

  if (dx.includes("gall") || dx.includes("chole") || dx.includes("biliary")) {
    return `PRIOR AUTHORISATION — CLINICAL JUSTIFICATION\n\nPatient: ${patient}\nProvisional diagnosis: ${form.diagnosis} (ICD-10 ${icd10})\nProposed procedure: ${proc}\nPolicy number: ${form.policyNumber}\nInsurer: ${ins}\n\n${patientContextLine}\n\nClinical rationale:\nThe patient has symptomatic biliary disease with recurrent pain and imaging-supported pathology. Conservative management has not provided sustained relief. The requested procedure is medically necessary now to prevent progression and recurrent admission-level symptoms.\n\nCase evidence used:\n${evidenceBlock || "Core chart evidence reviewed from uploaded documents and lab records."}\n\n${unresolvedBlock}Request:\nKindly authorise the proposed intervention and related hospitalisation under active policy benefits and applicable limits.\n\nAuthorised treating physician`;
  }
  if (dx.includes("cabg") || dx.includes("coronary") || dx.includes("ischemic") || dx.includes("cad")) {
    return `PRIOR AUTHORISATION — CLINICAL JUSTIFICATION\n\nPatient: ${patient}\nProvisional diagnosis: ${form.diagnosis} (ICD-10 ${icd10})\nProposed procedure: ${proc}\nPolicy number: ${form.policyNumber}\nInsurer: ${ins}\n\n${patientContextLine}\n\nClinical rationale:\nThis case reflects significant coronary disease with documented functional limitation and objective imaging support. Revascularisation has been advised by treating specialty teams after review of available investigations and ongoing symptom burden.\n\nCase evidence used:\n${evidenceBlock || "Cardiology and procedure-supporting chart evidence reviewed."}\n\n${unresolvedBlock}Request:\nPlease grant pre-authorisation for the proposed cardiac intervention, inpatient monitoring, and indicated peri-procedural care.\n\nCardiology / CTVS team`;
  }
  if (dx.includes("append")) {
    return `PRIOR AUTHORISATION — CLINICAL JUSTIFICATION\n\nPatient: ${patient}\nProvisional diagnosis: ${form.diagnosis} (ICD-10 ${icd10})\nProposed procedure: ${proc}\nPolicy number: ${form.policyNumber}\nInsurer: ${ins}\n\n${patientContextLine}\n\nClinical rationale:\nThe presentation and workup are consistent with appendicitis requiring urgent operative management. Delay may increase risk of perforation and septic complications; therefore expedited intervention is requested.\n\nCase evidence used:\n${evidenceBlock || "Acute-care chart evidence reviewed for surgical urgency."}\n\n${unresolvedBlock}Request:\nKindly approve emergency / expedited surgical management and associated admission charges under policy terms.\n\nSurgical team`;
  }
  if (/\b(tumou?r|neoplasm|oncolog|carcinoma|sarcoma|metasta|malignan)\b/.test(dx)) {
    const tumorDocLine = tumorSignals.length
      ? tumorSignals
          .slice(0, 3)
          .map((d) => `${d.title} (${d.effectiveDate})`)
          .join("; ")
      : "No explicit histopathology/biopsy-labelled document detected in the attached chart set for this run.";
    return `PRIOR AUTHORISATION — CLINICAL JUSTIFICATION\n\nPatient: ${patient}\nProvisional diagnosis: ${form.diagnosis} (ICD-10 ${icd10})\nProposed procedure: ${proc}\nPolicy number: ${form.policyNumber}\nInsurer: ${ins}\n\n${patientContextLine}\n\nClinical rationale:\nThis request is for a tumor-pathway case requiring diagnosis-specific escalation. The packet links disease context to the requested intervention and frames site/stage-pathway reasoning for insurer review.\n\nTumor-specific evidence:\n- Potential pathology/histology-linked records: ${tumorDocLine}\n- Procedure linkage stated as: ${proc}\n- Reason-for-PA narrative: ${clip(form.reasonForPa, 280)}\n\nAdditional chart evidence:\n${evidenceBlock || "Uploaded chart evidence reviewed for tumor workflow readiness."}\n\n${unresolvedBlock}Request:\nPlease authorise the planned tumor-pathway intervention and associated hospitalisation under policy benefits.\n\nTreating oncology / surgical team`;
  }
  return `PRIOR AUTHORISATION — CLINICAL JUSTIFICATION\n\nPatient: ${patient}\nProvisional diagnosis: ${form.diagnosis} (ICD-10 ${icd10})\nProposed procedure: ${proc}\nPolicy number: ${form.policyNumber}\nInsurer: ${ins}\n\n${patientContextLine}\n\nClinical rationale:\n${form.reasonForPa}\n\nCase evidence used:\n${evidenceBlock || "Treating records, investigations, and specialist notes reviewed."}\n\n${unresolvedBlock}Request:\nWe request pre-authorisation / cashless approval for the above admission and intervention in line with policy entitlements.\n\nTreating physician`;
}

function toAutoAttachmentName(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function buildAutoAttachmentUploads(
  chart: EhrPatient | null,
  form: FormState,
  icd10: string,
): Record<string, PaPhysicalAttachment[]> {
  const uploadedAt = new Date().toISOString();
  const map: Record<string, PaPhysicalAttachment[]> = {};
  for (const label of PA_ATTACHMENT_LABELS) map[label] = [];

  if (chart) {
    const docs = chart.documents ?? [];
    const idAndCard = docs.filter((d) => d.kind === "ID_PROOF" || d.kind === "INSURANCE_CARD");
    map["Photo ID / insurance card copy"] = idAndCard.map((d) => ({
      name: `${toAutoAttachmentName(d.kind)}-${toAutoAttachmentName(chart.uhid)}-${d.effectiveDate}.pdf`,
      mimeType: "application/pdf",
      sizeBytes: Math.max(22_000, d.summary.length * 45),
      uploadedAt,
    }));

    const clinicianDocs = docs.filter((d) =>
      d.kind === "SURGEON_NOTE" || d.kind === "CARDIOLOGY_NOTE" || d.kind === "ANESTHESIA_FITNESS",
    );
    const signedSpecialists = (chart.specialistNotes ?? [])
      .filter((n) => n.signed)
      .slice(0, 2)
      .map((n) => ({
        name: `signed-${toAutoAttachmentName(n.specialty)}-note-${n.dated}.txt`,
        mimeType: "text/plain",
        sizeBytes: Math.max(6_000, n.headline.length * 24),
        uploadedAt,
      }));
    map["Treating physician certificate / fitness where applicable"] = [
      ...clinicianDocs.map((d) => ({
        name: `${toAutoAttachmentName(d.kind)}-${d.effectiveDate}.pdf`,
        mimeType: "application/pdf",
        sizeBytes: Math.max(18_000, d.summary.length * 40),
        uploadedAt,
      })),
      ...signedSpecialists,
    ];

    const investigationDocs = docs.filter((d) =>
      d.kind === "LAB_PANEL" ||
      d.kind === "USG" ||
      d.kind === "CT" ||
      d.kind === "MRI" ||
      d.kind === "ECHO" ||
      d.kind === "ANGIOGRAPHY",
    );
    const labFiles = (chart.labs ?? []).slice(0, 4).map((l) => ({
      name: `lab-${toAutoAttachmentName(l.panel)}-${l.collectedAt}.csv`,
      mimeType: "text/csv",
      sizeBytes: Math.max(4_500, l.impression.length * 18),
      uploadedAt,
    }));
    map["Investigation reports (labs, imaging)"] = [
      ...investigationDocs.map((d) => ({
        name: `${toAutoAttachmentName(d.kind)}-${d.effectiveDate}.pdf`,
        mimeType: "application/pdf",
        sizeBytes: Math.max(16_500, d.summary.length * 38),
        uploadedAt,
      })),
      ...labFiles,
    ];
  }

  map["Provisional diagnosis with ICD-10"] = [
    {
      name: `diagnosis-icd-${toAutoAttachmentName(form.uhid || form.patientName || "case")}.txt`,
      mimeType: "text/plain",
      sizeBytes: Math.max(2_400, `${form.diagnosis} ${icd10}`.length * 28),
      uploadedAt,
    },
  ];

  map["Estimated break-up of hospitalisation charges"] = [
    {
      name: `cost-estimate-${toAutoAttachmentName(form.uhid || form.patientName || "case")}.xlsx`,
      mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      sizeBytes: 12_000,
      uploadedAt,
    },
  ];

  return map;
}

function hintForCrossCheck(passed: boolean, base: string) {
  return passed
    ? `${base} — criterion satisfied when replayed against parsed records and mapped insurer rules.`
    : `${base} — criterion not satisfied: extracted fields, dates, or attachments do not meet the mapped insurer threshold for this check.`;
}

function clip(s: string, max: number): string {
  const t = s.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max)}…`;
}

function buildFailureGuide(
  form: FormState,
  row: { id: string; question: string; source?: string },
  chart: EhrPatient | null,
): NoFailureGuide {
  const ins = coerceInsurerName(form.insurerName);
  const proc = form.plannedProcedure || "(empty planned procedure)";
  const dx = form.diagnosis || "(empty diagnosis)";
  const pol = form.policyNumber || "(empty on PA form)";
  const q = row.question;

  const paPol = (form.policyNumber || "").trim();
  const ehrPol = chart?.policyNumberOnFile?.trim() ?? "(no chart — cannot read policyNumberOnFile)";
  const specLines =
    chart?.specialistNotes?.map((n) => `  • ${n.specialty} · ${n.dated} · signed=${n.signed} · ${clip(n.headline, 80)}`) ?? [];
  const docKinds = chart?.documents?.map((d) => `${d.kind}:${d.effectiveDate}`) ?? [];
  const latestLab = chart?.labs?.length
    ? [...chart.labs].sort((a, b) => (a.collectedAt < b.collectedAt ? 1 : -1))[0]
    : null;

  if (row.id === "t-policy-link" || row.id === "SH-PA-§4.1") {
    return {
      what: `We compared the policy number on your request (“${paPol || "empty"}”) with what’s on the patient chart (“${ehrPol}”). They have to match letter for letter (ignoring capital letters).`,
      why: `${ins} (and most payers) won’t tie a request to a member if the policy line doesn’t match what’s on file — it’s how wrong‑person errors get caught.`,
      how: `NeMo reads the number from this page and the number stored on the embedded chart for the same patient, normalises them the way a desk would, and checks equality.`,
      toFix: `Copy the policy number from the chart or card into the “Policy number” field on this form (it should be «${chart?.policyNumberOnFile ?? "whatever the chart shows"}» for this patient), then run the check again.`,
    };
  }
  if (row.id === "t-identity" || row.id === "HDFC-ID-LINK" || row.id === "SH-ID-REG") {
    const paN = normalizePersonName(form.patientName);
    const ehrN = chart ? normalizePersonName(chart.name) : "";
    const nameMatch = Boolean(paN && ehrN && paN === ehrN);
    return {
      what: `We compared the patient name you typed (“${paN}”) with registration (“${ehrN || "no chart linked"}”). Match: ${nameMatch ? "yes" : "no"}. Hospital ID on chart: “${chart?.uhid ?? "—"}” (${chart?.uhid?.length ?? 0} characters).`,
      why: `If the name doesn’t match the chart, we might be looking at the wrong person — that’s why this gate exists before anything else runs.`,
      how: `NeMo trims extra spaces, ignores capital letters, and checks the name exactly; it also checks that the chart has a real-looking hospital ID.`,
      toFix: `Use the exact name from the mock chart (or pick the patient from the directory so it fills in for you). Fix typos and middle initials so it matches registration.`,
    };
  }
  if (row.id === "t-sh-surgeon" || row.id === "SH-SURG-SIGN") {
    return {
      what: `Star Health wants a signed surgeon’s opinion for this pathway. Planned procedure: «${clip(proc, 120)}». Diagnosis: «${clip(dx, 120)}». Notes from specialists on the chart (${specLines.length}):\n${specLines.length ? specLines.join("\n") : "  (none found)"}\nWe’re looking for someone whose role reads like surgery and whose note is signed.`,
      why: `For gallbladder and similar surgery, Star’s pack asks for a treating surgeon on the record so the desk isn’t guessing who owns the decision.`,
      how: `NeMo scans the specialist notes on the chart for surgery-type specialties and checks that at least one note is marked signed.`,
      toFix: `Choose a demo patient whose chart already has a signed general‑surgery note, or add one in the mock EHR data with “surgery” in the specialty and signed turned on.`,
    };
  }
  if (row.id === "t-sh-imaging" || row.id === "SH-SURG-IMG-15") {
    const imgs = chart?.documents?.filter((d) => d.kind === "USG" || d.kind === "CT") ?? [];
    const imgPick = imgs.length
      ? [...imgs].sort((a, b) => (a.effectiveDate < b.effectiveDate ? 1 : -1))[0]
      : null;
    return {
      what: `For this diagnosis and procedure («${clip(dx + " | " + proc, 160)}»), Star wants a fresh ultrasound or CT. We found ${imgs.length} scan(s) on the chart. ${imgPick ? `The newest is a ${imgPick.kind} from ${imgPick.effectiveDate} — “${clip(imgPick.title, 60)}”.` : "There isn’t an ultrasound or CT attached yet."}`,
      why: `Insurers use recency rules so the picture of the patient’s anatomy still matches the day you’re asking for money — especially before surgery.`,
      how: `NeMo picks the latest ultrasound or CT by date and counts how many days sit between that date and the “as of” date you sent with the eligibility check.`,
      toFix: `Attach a scan dated within the last 15 days of that “as of” date, or adjust the case so this strict imaging rule doesn’t apply.`,
    };
  }
  if (row.id === "t-sh-labs" || row.id === "SH-LAB-ADM-7") {
    return {
      what: `Admission date on the chart: «${chart?.admissionDate ?? "n/a"}». Latest blood work we see: ${latestLab ? `“${latestLab.panel}” collected ${latestLab.collectedAt}` : "nothing in the lab list yet."}`,
      why: `Star wants baseline labs drawn close to admission so the team isn’t working off week‑old numbers when someone is about to go to theatre.`,
      how: `NeMo takes the most recent lab draw and counts the days between that date and the admission date on the chart.`,
      toFix: `Add labs with a collection date within a week of admission, or correct the admission date on the mock chart if it was typed wrong.`,
    };
  }
  if (row.id === "t-hdfc-necessity" || row.id === "HDFC-NEC-TXT") {
    const rf = form.reasonForPa;
    const a = analyzeHdfcMedicalNecessityNarrative(rf);
    const gaps: string[] = [];
    if (!a.lengthOk) gaps.push("the note is shorter than what this insurer expects (needs a fuller paragraph)");
    if (!a.escalation) gaps.push("it does not clearly say the patient needs admission or the planned procedure");
    if (!a.conservativeCourse) gaps.push("it does not describe simpler or outpatient care that was tried, or why it was not enough");
    if (!a.diagnostics) gaps.push("it does not mention labs, scans, or other test results that support the diagnosis");
    const gapText = gaps.length ? gaps.join(" • ") : "one or more expected topics are still missing";
    return {
      what: `NeMo read the “Reason for needing approval” box (${rf.length} characters). For HDFC Ergo it should read like a short clinical story, not a single line. What seems off: ${gapText}. Start of your text: «${clip(rf, 220)}».`,
      why: `This insurer wants to see the whole picture in everyday clinical language: what was tried first, what tests show now, and why hospital-level care or surgery is justified — not only a headline reason.`,
      how: `NeMo checks that your text is long enough and that it actually names each of those three ideas in words a reviewer can find while reading once.`,
      toFix: `Add two to four clear sentences: what gentler or at-home / clinic treatment was tried and how the patient still did poorly; which recent blood tests, imaging, or reports support the diagnosis; and in plain terms why admission or the planned procedure is the right next step.`,
    };
  }
  if (row.id === "t-hdfc-procedure-code" || row.id === "HDFC-PROC-MAP") {
    const p = proc.trim();
    return {
      what: `You wrote «${clip(form.plannedProcedure, 160)}» (${p.length} characters), with diagnosis «${clip(dx, 120)}». Clause ${row.id} in the HDFC policy bank expects enough characters that the desk can see what admission or procedure line you mean.`,
      why: `The live policy table row you bound to is about schedule mapping — one-word “surgery” is usually too thin.`,
      how: `NeMo counts meaningful length on the planned procedure / care line after the chart merge, exactly as the eligibility engine did.`,
      toFix: `Expand the planned care line into a short clinical phrase (for example “Inpatient medical management for acute constipation” or “Laparoscopic cholecystectomy”) so it clears the same bar on re-run.`,
    };
  }
  if (row.id === "t-cardiac-angio" || row.id === "SH-CV-ANG-90") {
    const ang = chart?.documents?.filter((d) => d.kind === "ANGIOGRAPHY") ?? [];
    const latestAng =
      ang.length > 0 ? [...ang].sort((a, b) => (a.effectiveDate < b.effectiveDate ? 1 : -1))[0]! : null;
    return {
      what: `This case reads like heart bypass / blocked‑artery territory («${clip(`${dx} ${proc}`, 140)}»). Cath (angiography) reports on file: ${ang.length}. ${latestAng ? `Newest cath is dated ${latestAng.effectiveDate} — “${clip(latestAng.title, 50)}”.` : ""}`,
      why: `Before major heart surgery, payers expect a recent cath so everyone agrees which vessels are in play.`,
      how: `NeMo looks for a cath report on the chart and measures how old it is compared to the date you sent with the request.`,
      toFix: `Upload a cath report within the last 90 days of that date, or correct the diagnosis/procedure if this isn’t actually a bypass case.`,
    };
  }
  if (row.id === "t-cardiac-fitness" || row.id === "SH-CV-FIT") {
    const hasFit = chart?.documents?.some((d) => d.kind === "ANESTHESIA_FITNESS") ?? false;
    return {
      what: `Because this looks like a bypass‑type case, we checked for an anaesthesia fitness / clearance sheet. Present: ${hasFit ? "yes" : "no"}.`,
      why: `Hospitals and insurers both want proof that anaesthesia has seen the patient before major cardiac surgery.`,
      how: `NeMo simply checks whether that clearance appears among the uploaded documents on the chart.`,
      toFix: `Add an anaesthesia clearance PDF to the mock chart, or change the procedure wording if this isn’t a cardiac surgery pathway.`,
    };
  }
  if (row.id === "t-conservative" || row.id === "SH-CONS-4W") {
    const wk = chart?.conservativeWeeksDocumented ?? 0;
    return {
      what: `For elective gallbladder surgery the chart records ${wk} week(s) of conservative (non‑surgical) care before booking theatre. We’re looking for at least four weeks when this pathway applies.`,
      why: `The idea is to show the patient wasn’t rushed straight to surgery without a fair try at simpler treatment.`,
      how: `NeMo reads a single “weeks documented” number from the chart when the diagnosis and procedure look like gallbladder surgery.`,
      toFix: `Bump the documented weeks on the mock patient to four or more, or pick a case that isn’t elective gallstone surgery so this rule doesn’t fire.`,
    };
  }
  if (row.id === "t-kyc-docs" || row.id === "SH-KYC") {
    const idp = chart?.documents?.some((d) => d.kind === "ID_PROOF") ?? false;
    const card = chart?.documents?.some((d) => d.kind === "INSURANCE_CARD") ?? false;
    return {
      what: `We looked for a government photo ID and a picture of the insurance card among the chart uploads. ID: ${idp ? "found" : "missing"}. Card: ${card ? "found" : "missing"}. Other document types on file (first few): ${docKinds.slice(0, 8).join("; ") || "none listed"}.`,
      why: `Almost every cashless packet needs who the person is and which policy they’re on — those two attachments are the usual minimum.`,
      how: `NeMo checks the chart’s document list for the two attachment types this demo recognises as ID and card.`,
      toFix: `Add a clear ID scan and the member’s insurance card image to the mock chart for this patient, then re‑run.`,
    };
  }
  if (row.id === "t-narrative-min" || row.id === "SH-NARR-MIN") {
    const rf = form.reasonForPa;
    return {
      what: `The “reason for approval” box is ${rf.length} characters long; we ask for at least twenty‑five so the desk sees more than a one‑liner. Preview: «${clip(rf, 200)}».`,
      why: `A single short phrase doesn’t give anyone enough context to defend the admission if someone asks later.`,
      how: `NeMo counts characters after trimming — same idea as a word‑count gate on a portal.`,
      toFix: `Add a couple of sentences about why the patient is in hospital and what you’re asking the insurer to cover.`,
    };
  }
  if (row.id === "HDFC-NET") {
    return {
      what: `Clause ${row.id} in the HDFC policy bank checks network eligibility for cashless. Question: «${clip(q, 220)}».`,
      why: `Most IPD cashless flows require the hospital to sit on the payer’s network list for the active plan.`,
      how: `In this prototype NeMo treats the embedded hospital as in-network so the row can stay green while other clauses carry the clinical weight.`,
      toFix: `If you fork the mock catalog, align hospital codes with the network table your build ships with.`,
    };
  }
  if (row.id === "HDFC-ATTACH-CORE") {
    const kinds = chart?.documents?.map((d) => d.kind) ?? [];
    return {
      what: `Clause ${row.id} expects a government ID plus at least one investigation-style document on the chart. Kinds present: ${kinds.length ? kinds.join(", ") : "none"}.`,
      why: `Core attachments are how a desk triages identity and whether there is objective evidence for the stay.`,
      how: `NeMo walks the mock chart’s document list for ID_PROOF plus any USG/CT/MRI/LAB_PANEL/ECHO/ANGIOGRAPHY upload.`,
      toFix: `Add an ID scan and one dated investigation report to the mock chart JSON for this patient, then re-run.`,
    };
  }
  if (row.id === "t-final-gate") {
    return {
      what: `This last line is the “whole packet” view: if anything above failed, this line stays red until those items are fixed.`,
      why: `It’s the same instinct a senior reviewer has — don’t stamp ready if any single checklist item is still shouting no.`,
      how: `NeMo looks back at every other threshold in this same run and only turns this green when none of them failed.`,
      toFix: `Walk the list upward, open “See why” on each red row, fix the chart or the form fields it mentions, then run the eligibility step again from the top.`,
    };
  }

  if (row.id === "r1") {
    return {
      what: `Eligibility row r1 compares policy identity on this PA (\"${pol}\") against chart policy metadata for ${form.patientName}.`,
      why: `When policy identifiers drift, insurers commonly reject cashless packets even if clinical records are complete.`,
      how: `buildEligibilityQuestions now compares chart and PA policy strings deterministically (no random branch).`,
      toFix: `Update either PA policy number or chart policy value so they match exactly, then rerun.`,
    };
  }
  if (row.id === "r2") {
    return {
      what: `Coverage row r2 did not bind enough insurer clauses for diagnosis «${clip(dx, 120)}» and procedure «${clip(proc, 120)}».`,
      why: `If the payer databank cannot map your diagnosis/procedure wording to known clauses, coverage confidence drops.`,
      how: `buildEligibilityQuestions uses selectBoundThresholdRows() against policy hints + chart ICD/problem text.`,
      toFix: `Make diagnosis and planned procedure strings specific and consistent with chart language/ICD coding.`,
    };
  }
  if (row.id === "r3") {
    return {
      what: `Medical-necessity row r3 failed because reason-for-PA text is too sparse: «${clip(form.reasonForPa, 200)}».`,
      why: `Short one-line narratives are frequently returned by PA desks for insufficient clinical context.`,
      how: `Deterministic gate: NeMo checks trimmed narrative length and clause-level context requirements.`,
      toFix: `Expand reason-for-PA with symptoms, objective evidence, failed conservative care, and why admission/procedure is needed now.`,
    };
  }
  if (row.id.startsWith("r") && row.id.length <= 3) {
    return {
      what: `Checklist row ${row.id} did not pass for insurer ${ins}. Question: «${clip(q, 220)}».`,
      why: `This row is now computed from chart artefacts, bound clauses, and PA text alignment for the current patient.`,
      how: `buildEligibilityQuestions maps payer clause refs + chart fields to this row and emits deterministic pass/fail.`,
      toFix: `Open the failed row source line, add the missing artefact or adjust diagnosis/procedure wording, then rerun.`,
    };
  }
  if (row.id === "r11") {
    return {
      what: `Identity row r11 checks whether PA identifiers and linked chart registration resolve to the same person.`,
      why: `Identifier drift causes payer desk escalations and potential member mismatch.`,
      how: `NeMo compares normalized patient name + UHID linkage against chart demographics.`,
      toFix: `Select the correct UHID and ensure patient name/policy lines align with chart registration.`,
    };
  }
  if (row.id === "r12") {
    return {
      what: `Attachment row r12 failed for Dx «${clip(dx, 100)}» / procedure «${clip(proc, 100)}». Chart docs found: ${chart?.documents?.length ?? 0}.`,
      why: `Core investigations and report evidence are needed for reviewer auditability.`,
      how: `NeMo inspects document families (lab/imaging/supporting reports) on the linked encounter chart.`,
      toFix: `Add missing investigation or consultant artefacts to the patient chart, then rerun.`,
    };
  }
  if (row.id === "r13") {
    return {
      what: `Row r13 flags exclusion/coverage uncertainty for Dx «${clip(dx, 120)}» and procedure «${clip(proc, 120)}».`,
      why: `If no strong clause set binds, NeMo cannot confidently separate covered pathways from exclusion zones.`,
      how: `Bound clause volume and chart linkage are used as proxy for coverage confidence.`,
      toFix: `Use precise insurer-facing terminology for procedure and confirm chart ICD/problem list reflects the same condition.`,
    };
  }
  if (row.id === "r14") {
    return {
      what: `Row r14 failed because admission context is incomplete for entitlement mapping (chart-linked admission missing or mismatched).`,
      why: `Room/package eligibility needs a concrete admission class + supporting encounter context.`,
      how: `NeMo checks whether an encounter chart was attached and whether key admission artefacts exist.`,
      toFix: `Pick a valid UHID from the embedded EHR and ensure admission details are present before rerun.`,
    };
  }
  if (row.id === "r15") {
    return {
      what: `Final local gate r15 failed because at least one critical prerequisite (policy match, core attachments, investigations, narrative quality) is missing.`,
      why: `Even with clinical fit, incomplete packet structure causes preventable payer rework.`,
      how: `r15 aggregates deterministic prerequisite checks from this same run.`,
      toFix: `Resolve the failed prerequisite rows above, then rerun; r15 will turn yes once all inputs are complete.`,
    };
  }
  return {
    what: `We don’t have a tailored “why” paragraph for check “${row.id}” yet. The question was: «${clip(q, 240)}».`,
    why: `New or renamed checks sometimes land before the friendly copy catches up — the short explanation under the row and the grey text from the engine are still trustworthy.`,
    how: `NeMo still ran the rule; it just fell back to this generic explainer instead of a custom story.`,
    toFix: `Read the question and source text on the row itself, adjust the chart or form fields they imply, and re-run. If this id keeps appearing, ask the team to add a human explainer for it.`,
  };
}

function yesEvidenceFullText(g: YesEvidenceGuide): string {
  return [`What data was collected\n\n${g.collected}`, `How NeMo checked\n\n${g.method}`, `Where this data resides\n\n${g.resides}`].join(
    "\n\n",
  );
}

function buildYesEvidenceGuide(
  form: FormState,
  row: { id: string; question: string; source: string; answer: "yes" | "no" },
): YesEvidenceGuide | undefined {
  if (row.answer !== "yes") return undefined;
  const outcome = row.source.trim() || `NeMo marked threshold ${row.id} as satisfied for this replay.`;
  const ins = form.insurerName;
  const baseResides = `Everything NeMo used for this answer lives in two places: the mock hospital chart and policy bundle we pulled for you when this case ran, and the PA fields you see on this screen. The insurer rules for ${ins} were applied in one pass — there’s no separate warehouse behind the scenes in this demo.`;

  switch (row.id) {
    case "t-policy-link":
    case "SH-PA-§4.1":
      return {
        collected: `Policy identifier on the PA form (“${form.policyNumber || "—"}”) and policy-on-file on the admission record. ${outcome}`,
        method: `NeMo compared the two policy strings the way a human would after a coffee: trim spaces, ignore capitals, and ask “same number or not?”.`,
        resides: `The policy box on this form, and the policy line stored on the embedded chart for ${form.uhid || "this patient"}.`,
      };
    case "t-identity":
    case "HDFC-ID-LINK":
    case "SH-ID-REG":
      return {
        collected: `Legal name on the PA draft, registration name on ADT, and primary UHID/MRN. ${outcome}`,
        method: `NeMo lined up the names without getting fussy about capitals or double spaces, and made sure the hospital ID looks real.`,
        resides: `Registration block on the mock chart and the patient name / ID fields on this page.`,
      };
    case "t-sh-surgeon":
    case "SH-SURG-SIGN":
      return {
        collected: `Signed notes from specialists, with their role and whether the signature flag is set. ${outcome}`,
        method: `NeMo looked for someone whose role reads like a surgeon and checked that their note is actually signed.`,
        resides: `Specialist notes section of the mock chart (you can eyeball the same list in Reference → Mock EHR).`,
      };
    case "t-sh-imaging":
    case "SH-SURG-IMG-15":
      return {
        collected: `Ultrasound and CT reports on the chart, with the dates printed on each report. ${outcome}`,
        method: `NeMo picked the newest scan and counted how many days sit between that date and the “as of” date you sent with the check.`,
        resides: `Imaging documents attached to the mock chart for this patient.`,
      };
    case "t-sh-labs":
    case "SH-LAB-ADM-7":
      return {
        collected: `Blood work panels with collection dates. ${outcome}`,
        method: `NeMo used the latest draw and measured how close it sits to the admission date on the chart.`,
        resides: `Lab section of the mock chart, plus the admission date at the top of the same record.`,
      };
    case "t-hdfc-necessity":
    case "HDFC-NEC-TXT":
      return {
        collected: `Everything you typed in the “Reason for needing approval” box on this form (after any chart details were copied in). ${outcome}`,
        method: `NeMo checks that the text is long enough and plainly mentions three ideas: why admission or the procedure is needed; what simpler care was tried first and did not work; and what labs or scans back up the diagnosis.`,
        resides: `The same “Reason for needing approval” field you see on this page for the draft case.`,
      };
    case "t-hdfc-procedure-code":
    case "HDFC-PROC-MAP":
      return {
        collected: `Planned procedure / care line from the PA form (post–EHR merge), character count ${form.plannedProcedure.trim().length}. ${outcome}`,
        method: `NeMo uses the same length bar the eligibility engine used for clause HDFC-PROC-MAP in the active policy bank.`,
        resides: `The “Planned procedure” field on this form.`,
      };
    case "t-cardiac-angio":
    case "SH-CV-ANG-90":
      return {
        collected: `Cath reports on file and how old they are next to the date you’re checking against. ${outcome}`,
        method: `If the case reads like bypass work, NeMo insists on a cath dated within the last ninety days; otherwise it skips this politely.`,
        resides: `Cardiac catheterisation documents on the mock chart, plus the “as of” date from your eligibility request.`,
      };
    case "t-cardiac-fitness":
    case "SH-CV-FIT":
      return {
        collected: `Whether an anaesthesia clearance shows up among the uploads when the case looks like bypass surgery. ${outcome}`,
        method: `For heart‑surgery wording NeMo scans attachments for a clearance sheet; for other cases it doesn’t nag.`,
        resides: `Documents list on the mock chart.`,
      };
    case "t-conservative":
    case "SH-CONS-4W":
      return {
        collected: `How many weeks of conservative care the chart says you tried before booking gallbladder surgery. ${outcome}`,
        method: `Only runs when the story looks like elective gallstones; otherwise NeMo marks it as not applicable.`,
        resides: `The “weeks of conservative care” field on the mock chart, next to the gallbladder diagnosis text.`,
      };
    case "t-kyc-docs":
    case "SH-KYC":
      return {
        collected: `Whether we can see an ID scan and the insurance card in the chart bundle. ${outcome}`,
        method: `NeMo walks the attachment list and checks off the two must‑have items — same for ${ins} here because the demo uses one KYC strip for everyone.`,
        resides: `Uploaded documents on the mock chart.`,
      };
    case "t-narrative-min":
    case "SH-NARR-MIN":
      return {
        collected: `How long the free‑text “reason for approval” is. ${outcome}`,
        method: `NeMo counts characters — a light‑touch way to make sure someone actually wrote a paragraph.`,
        resides: `The reason‑for‑approval box on this form.`,
      };
    case "HDFC-NET":
      return {
        collected: `Hospital network flag for the active HDFC plan snapshot. ${outcome}`,
        method: `Prototype treats the embedded facility as in-network when this clause from the policy bank binds.`,
        resides: `Implicit network stub on the server for this demo hospital.`,
      };
    case "HDFC-ATTACH-CORE":
      return {
        collected: `ID scan plus investigation-style uploads on the chart. ${outcome}`,
        method: `NeMo walks the document list for ID_PROOF and at least one USG/CT/MRI/LAB_PANEL/ECHO/ANGIOGRAPHY entry.`,
        resides: `Mock chart attachments for this UHID.`,
      };
    case "t-final-gate":
      return {
        collected: `Whether any earlier line in this same checklist failed. ${outcome}`,
        method: `NeMo looks back at the whole list and only lights this green when nothing above is red.`,
        resides: `The combined result of this eligibility run — it isn’t a separate document.`,
      };
    default:
      return {
        collected: `For this line NeMo looked at the usual suspects: who the patient is (${form.patientName}), hospital ID ${form.uhid || "—"}, diagnosis “${form.diagnosis}”, procedure “${form.plannedProcedure}”, and that you’re on ${ins}. ${outcome}`,
        method: `The checklist replayed this question against the same mock chart and form snapshot you already sent — nothing hidden, just the rules for this insurer on this pass.`,
        resides: baseResides,
      };
  }
}

function attachCrossCheckGuides(
  form: FormState,
  rows: Omit<Requirement, "stage" | "failureGuide" | "yesEvidence">[],
  chart: EhrPatient | null,
): Omit<Requirement, "stage">[] {
  return rows.map((row) => {
    if (row.answer === "no") return { ...row, failureGuide: buildFailureGuide(form, row, chart) };
    const yesEvidence = buildYesEvidenceGuide(form, row);
    return yesEvidence ? { ...row, yesEvidence } : row;
  });
}

function yn(value: boolean): "yes" | "no" {
  return value ? "yes" : "no";
}

function rowLooksSatisfied(
  row: PolicyThresholdRow,
  chart: EhrPatient | null,
  form: FormState,
  icdCodes: string[],
  narrativeOk: boolean,
): boolean {
  const combinedText = `${form.diagnosis} ${form.plannedProcedure} ${form.reasonForPa}`.toLowerCase();
  const byDxHint = (row.diagnosisHint ?? []).some((h) => combinedText.includes(h.toLowerCase()));
  const byProcHint = (row.procedureHint ?? []).some((h) => combinedText.includes(h.toLowerCase()));
  const byIcdHint = (row.icd10PrefixHint ?? []).some((prefix) =>
    icdCodes.some((code) => code.toLowerCase().startsWith(prefix.toLowerCase())),
  );
  const bySignal = (row.chartSignals ?? []).every((signal) => {
    if (!chart) return false;
    switch (signal) {
      case "id_proof":
        return chart.documents.some((d) => d.kind === "ID_PROOF");
      case "insurance_card":
        return chart.documents.some((d) => d.kind === "INSURANCE_CARD");
      case "labs_near_admission":
        return chart.labs.length > 0;
      case "imaging_recency_15d":
        return chart.documents.some((d) => ["USG", "CT", "MRI", "ECHO", "ANGIOGRAPHY"].includes(d.kind));
      case "signed_surgery_note":
      case "signed_cardiology_note":
        return chart.specialistNotes.some((n) => n.signed);
      case "angiography_recency_90d":
        return chart.documents.some((d) => d.kind === "ANGIOGRAPHY");
      case "anaesthesia_fitness_doc":
        return chart.documents.some((d) => d.kind === "ANESTHESIA_FITNESS");
      case "conservative_weeks_4":
        return (chart.conservativeWeeksDocumented ?? 0) >= 4;
      default:
        return true;
    }
  });

  if (row.clauseRef === "SH-NARR-MIN" || row.clauseRef === "HDFC-NEC-TXT") return narrativeOk;
  if (row.clauseRef === "SH-PA-§4.1")
    return !!form.policyNumber && !!chart?.policyNumberOnFile && form.policyNumber.trim().toUpperCase() === chart.policyNumberOnFile.trim().toUpperCase();
  if (row.clauseRef === "SH-ID-REG" || row.clauseRef === "HDFC-ID-LINK") return !!chart && normalizePersonName(form.patientName) === normalizePersonName(chart.name);
  if (row.clauseRef === "SH-KYC" || row.clauseRef === "HDFC-ATTACH-CORE")
    return !!chart && chart.documents.some((d) => d.kind === "ID_PROOF") && chart.documents.some((d) => d.kind === "INSURANCE_CARD");

  // If this row bound for this encounter, treat it as satisfied when at least one artefact family is present.
  return bySignal || byDxHint || byProcHint || byIcdHint;
}

function buildEligibilityQuestions(form: FormState, chart: EhrPatient | null): Omit<Requirement, "stage">[] {
  const insurer = coerceInsurerName(form.insurerName);
  const bank = getPolicyBank(insurer);
  const paProfile = buildDynamicPaProfile(bank, form.diagnosis, form.plannedProcedure, chart, form);
  const chartDx = chart ? getProblemList(chart).map((r) => r.description) : [];
  const chartIcd10Codes = chart ? getProblemList(chart).map((r) => r.icd10) : [];
  const boundRows = selectBoundThresholdRows(bank, form.diagnosis, form.plannedProcedure, chartDx, chartIcd10Codes);
  const policyNumberConsistent =
    !!form.policyNumber &&
    !!chart?.policyNumberOnFile &&
    form.policyNumber.trim().toUpperCase() === chart.policyNumberOnFile.trim().toUpperCase();
  const identityConsistent = !!chart && normalizePersonName(form.patientName) === normalizePersonName(chart.name);
  const hasCoreAttachments = !!chart && chart.documents.some((d) => d.kind === "ID_PROOF") && chart.documents.some((d) => d.kind === "INSURANCE_CARD");
  const hasInvestigationDocs =
    !!chart && chart.documents.some((d) => ["USG", "CT", "MRI", "LAB_PANEL", "ECHO", "ANGIOGRAPHY"].includes(d.kind));
  const narrativeOk = form.reasonForPa.trim().length >= 25;
  const baseRows: Omit<Requirement, "stage">[] = [
    {
      id: "r1",
      question: `Is policy ${form.policyNumber || "member policy"} active for ${form.patientName}?`,
      answer: chart ? yn(policyNumberConsistent) : "yes",
      source: "",
    },
    {
      id: "r2",
      question: `Is ${form.plannedProcedure || "the planned procedure"} covered by ${insurer}?`,
      answer: yn(boundRows.length > 0),
      source: "",
    },
    {
      id: "r3",
      question: `Is reason for PA aligned to medical necessity: "${form.reasonForPa.slice(0, 70)}${form.reasonForPa.length > 70 ? "..." : ""}"?`,
      answer: yn(narrativeOk),
      source: "",
    },
  ];
  const base: Omit<Requirement, "stage">[] = baseRows.map((row) => ({
    ...row,
    source: hintForCrossCheck(
      row.answer === "yes",
      row.id === "r1"
        ? `${insurer} eligibility / member-policy snapshot`
        : row.id === "r2"
          ? `${insurer} procedure schedule crosswalk`
          : "Reason-for-PA vs treating-note necessity phrasing",
    ),
  }));
  const ruleDerived: Omit<Requirement, "stage">[] = boundRows.slice(0, 6).map((row, idx) => {
    const answer: "yes" | "no" = yn(rowLooksSatisfied(row, chart, form, chartIcd10Codes, narrativeOk));
    return {
      id: `r${4 + idx}`,
      question: `Does case satisfy ${insurer} clause ${row.clauseRef}: ${row.ruleText}?`,
      answer,
      source: hintForCrossCheck(answer === "yes", `${insurer} clause ${row.clauseRef}`),
    };
  });
  const procedureDerived: Omit<Requirement, "stage">[] = paProfile.qaSeed.map((q, idx) => {
    const answer: "yes" | "no" = q.answer;
    return {
      id: `r${4 + ruleDerived.length + idx}`,
      question: q.question,
      answer,
      source: hintForCrossCheck(answer === "yes", q.source),
    };
  });

  const fillerRows: Omit<Requirement, "stage">[] = [
    {
      id: "r11",
      question: "Are patient identifiers consistent across HIS and insurer records?",
      answer: chart ? yn(identityConsistent) : "yes",
      source: "",
    },
    {
      id: "r12",
      question: "Are required labs and key reports attached for reviewer audit?",
      answer: yn(hasInvestigationDocs),
      source: "",
    },
    {
      id: "r13",
      question: "Are exclusions flags clear for this diagnosis-procedure pairing?",
      answer: yn(boundRows.length > 0),
      source: "",
    },
    {
      id: "r14",
      question: "Is requested admission type aligned with policy entitlement?",
      answer: yn(!!chart),
      source: "",
    },
    {
      id: "r15",
      question: "Can this case proceed to final PA submission?",
      answer: yn(policyNumberConsistent && hasCoreAttachments && hasInvestigationDocs && narrativeOk),
      source: "",
    },
  ];
  const filler: Omit<Requirement, "stage">[] = fillerRows.map((row) => ({
    ...row,
    source: hintForCrossCheck(
      row.answer === "yes",
      row.id === "r11"
        ? "UHID / member ID consistency"
        : row.id === "r12"
          ? "Mandatory attachment checklist"
          : row.id === "r13"
            ? "Exclusion parse for diagnosis + procedure"
            : row.id === "r14"
              ? "Room / package entitlement"
              : "Final eligibility synthesis",
    ),
  }));
  const merged = [...base, ...ruleDerived, ...procedureDerived, ...filler].slice(0, 15);
  return attachCrossCheckGuides(form, merged, chart);
}

function rollPolicyReadingRoll(form: FormState, policyBank: PolicyDatabankEntry): PolicyReadingRoll {
  return {
    details: policyReadingLinesFromBankEntry(policyBank, form.insurerName, form.diagnosis, form.plannedProcedure),
    unusualDetailIndices: [],
    policyConcern: null,
  };
}

/** Plain-language step story for “Reviewing patient eligibility” — driven only by form + chart + step lines (changes with mock data). */
function buildHumanEligibilityStepNarrative(
  title: string,
  form: FormState,
  chart: EhrPatient | null,
  policyBank: PolicyDatabankEntry,
  detailLines: string[],
  policyConcern?: { title: string; discrepancy: string },
): string {
  const ins = form.insurerName;
  const dx =
    (form.diagnosis || (chart ? getProblemList(chart)[0]?.description : "") || chart?.diagnoses[0] || "").trim() ||
    "the working diagnosis on file";
  const proc = (form.plannedProcedure || "").trim() || "the planned intervention on file";

  if (title === "Policy active") {
    const paPol = (form.policyNumber || "").trim();
    const chartPol = chart?.policyNumberOnFile?.trim();
    const polSentence =
      paPol && chartPol
        ? paPol.toUpperCase() === chartPol.toUpperCase()
          ? `The policy number on your PA (${paPol}) matches the one on the admission record (${chartPol}), so NeMo treats the member shell as consistent.`
          : `Your PA shows policy ${paPol} while the chart still carries ${chartPol}—use one agreed number across both places before a real submission.`
        : paPol
          ? `NeMo took ${paPol} from the PA as the policy reference for this run.`
          : chartPol
            ? `No policy was typed on the PA, so NeMo used the chart value ${chartPol}.`
            : "NeMo did not see a policy string on the PA or chart—fill it before a real submission.";
    return [
      `NeMo confirmed it is running a ${ins} cashless-style pass for ${form.patientName} using hospital ID ${form.uhid}.`,
      polSentence,
      `The insurer TPA forwarding channel on the form reads ${form.tpaName || "—"}. In this prototype the eligibility ping is always treated as “active” so later steps have a stable payer context.`,
    ].join("\n\n");
  }

  if (title === "Reading insurer policy data") {
    const bank = policyBank;
    const headingsFromRun = detailLines
      .filter((l) => l.trim().startsWith("→"))
      .map((l) =>
        l
          .replace(/^\s*→\s*/, "")
          .replace(/\s*\(encounter-relevant\)\s*$/i, "")
          .trim(),
      );
    const headings =
      headingsFromRun.length > 0 ? headingsFromRun : bank.policyBooklets.map((b) => b.title);
    const concern =
      policyConcern?.title && policyConcern?.discrepancy
        ? `\n\nNeMo also flagged a desk-review item: ${policyConcern.title}. ${policyConcern.discrepancy}`
        : "";
    const headingBullets = headings.map((h) => `• ${h}`).join("\n");
    return [
      `NeMo opened only ${bank.shortTitle} (${bank.rulesetId}) for ${ins}.`,
      `Case context used for policy scan: ${dx} with ${proc}.`,
      `Headings NeMo actually read, in that order:\n${headingBullets}`,
      concern ? `Desk-review concern:\n• ${policyConcern?.title}: ${policyConcern?.discrepancy}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  if (title === "Extracting data from HIS/EHR") {
    const extractedBullets = detailLines
      .filter((l) => l.startsWith("Extracted ·"))
      .map((l) => {
        const m = l.match(/^Extracted ·\s*([^:]+):\s*(.+?)\s*←\s*(.+)$/);
        return m
          ? `• ${m[1].trim()} — NeMo read “${m[2].trim()}” from ${m[3].trim()}.`
          : `• ${l.trim()}`;
      });
    if (!chart) {
      return [
        `NeMo could not attach a mock chart for ${form.uhid}, so there were no radiology rows, lab rows, or consultant notes to harvest automatically.`,
        `For this run it is leaning entirely on what you typed: diagnosis ${dx}, procedure ${proc}, and reason-for-PA starting «${clip(form.reasonForPa, 200)}».`,
        extractedBullets.length ? `It still normalised these procedure-profile facts for replay:\n${extractedBullets.join("\n")}` : "",
      ]
        .filter(Boolean)
        .join("\n\n");
    }
    const docLines = chart.documents.slice(0, 6).map(
      (d) => `• ${d.title} (${d.kind}, ${d.effectiveDate}) — ${clip(d.summary, 150)}`,
    );
    const labLines = chart.labs.slice(0, 3).map(
      (l) => `• ${l.panel} (${l.collectedAt}) — ${clip(l.impression, 130)}`,
    );
    const noteLines = chart.specialistNotes.slice(0, 3).map(
      (n) =>
        `• ${n.specialty} (${n.dated}${n.signed ? ", signed" : ", unsigned"}) — ${clip(n.headline, 130)}`,
    );
    return [
      `Patient snapshot`,
      `• ${chart.name} (${chart.age}y, ${chart.sex})`,
      `• Admitted ${chart.admissionDate} on ${chart.ward} under ${chart.attendingPhysician}`,
      `• PA context: ${dx} with ${proc}`,
      "",
      `Problems on chart`,
      `• ${problemListClinicalString(chart)}`,
      "",
      chart.documents.length
        ? [`Documents reviewed (${chart.documents.length})`, ...docLines].join("\n")
        : "Documents reviewed\n• No admission documents were found in this fixture.",
      chart.labs.length ? ["Laboratory data", ...labLines].join("\n") : "",
      chart.specialistNotes.length ? ["Consultant notes", ...noteLines].join("\n") : "",
      extractedBullets.length ? ["Insurer-facing fact list", ...extractedBullets].join("\n") : "",
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  if (title === "Compiling insurer thresholds") {
    const binds = detailLines.filter((l) => l.startsWith("BIND "));
    const paBinds = detailLines.filter((l) => l.startsWith("PA-BIND "));
    const encounterLine = detailLines.find((l) => l.startsWith("Encounter:")) ?? "";
    const scopeLine = detailLines.find((l) => l.startsWith("Threshold compile scoped")) ?? "";
    const compileSummary =
      detailLines.find((l) => l.startsWith("Compiling:")) ??
      detailLines.find((l) => l.includes(" of ") && l.includes(" rows from ")) ??
      "";
    const paPackLine =
      detailLines.find((l) => l.startsWith("Prior-authorisation desk pack")) ??
      detailLines.find((l) => l.startsWith("— Prior authorisation")) ??
      "";
    const chartFacts = detailLines.find((l) => l.startsWith("Chart facts:")) ?? "";
    const bindHuman = binds.map((l) => {
      const m = l.match(/^BIND\s+(\S+)\s+—\s*(.+)$/);
      return m ? `• ${m[1]} — ${m[2].trim()}` : `• ${l.trim()}`;
    });
    const paBindHuman = paBinds.map((l) => {
      const m = l.match(/^PA-BIND\s+(\S+)\s+—\s*(.+)$/);
      return m ? `• ${m[1]} (PA desk) — ${m[2].trim()}` : `• ${l.trim()}`;
    });
    return [
      encounterLine || `NeMo tied the encounter to ${form.patientName}, ${form.uhid}, and ${ins}.`,
      scopeLine || `It limited the rule table to ${ins} only.`,
      compileSummary || `It counted how many databank rows apply to ${dx} with ${proc}.`,
      paPackLine || "",
      chartFacts || (chart
        ? `Chart weighting used ${chart.documents.length} documents and ${chart.labs.length} labs from the admission above.`
        : "No chart was available, so only PA-side text fed the bind."),
      binds.length
        ? `For the upcoming checklist it materialised ${binds.length} concrete clinical obligations, including:\n${bindHuman.join("\n")}`
        : "No BIND rows were produced—double-check diagnosis and procedure wording if you expected a longer list.",
      paBinds.length
        ? `It also ran a separate prior-authorisation pass (${paBinds.length} public-theme rows bound), for example:\n${paBindHuman.slice(0, 8).join("\n")}${paBinds.length > 8 ? "\n• …" : ""}`
        : "",
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  return [
    `NeMo finished ${title} using the live strings on your PA and whatever chart was loaded for ${form.uhid}.`,
    `Diagnosis context: ${dx}; procedure context: ${proc}.`,
    detailLines.length
      ? `Technical trace lines (${detailLines.length}) are available under “Complete source-level trace” if you need the raw strings.`
      : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

function buildExtractionActivities(
  form: FormState,
  policyBank: PolicyDatabankEntry,
  policyRoll: PolicyReadingRoll,
  chart: EhrPatient | null,
): Omit<AgentActivity, "id" | "stage">[] {
  const insurer = form.insurerName;
  const policySignals = `${form.policyNumber} ${chart?.policyNumberOnFile ?? ""}`.toLowerCase();
  const policyLikelyInactive = /\binactive|lapse|expired|hold|blocked\b/.test(policySignals);
  const paProfile = buildDynamicPaProfile(policyBank, form.diagnosis, form.plannedProcedure, chart, form);
  const { extractedData } = buildExtractionFromChart(chart, form, {
    formOnlyFallbackRows: paProfile.formOnlyFallbackRows,
    boundClauseRefs: paProfile.boundClauseRefs,
  });
  const extractedLines = extractedData.map((e) => `Extracted · ${e.label}: ${e.value} ← ${e.source}`);
  return [
    {
      title: "Policy active",
      summary: `Validating member and policy activation for ${insurer}.`,
      details: [
        `Insurer channel: ${insurer} (rules engine profile loaded)`,
        `Policy number matched: ${form.policyNumber || "member policy on file"}`,
        `Member mapped to UHID ${form.uhid || "available in HIS"}`,
        policyLikelyInactive
          ? `Forwarding channel: ${form.tpaName} — eligibility ping suggests inactive/blocked policy state (review before proceeding).`
          : `Forwarding channel: ${form.tpaName} — eligibility ping returned active`,
      ],
    },
    {
      title: "Reading insurer policy data",
      summary: `Walking ${insurer}-specific policy artefacts for "${form.plannedProcedure}" and diagnosis "${form.diagnosis}".`,
      details: policyRoll.details,
      unusualDetailIndices: policyRoll.unusualDetailIndices,
      policyConcern: policyRoll.policyConcern ?? undefined,
    },
    {
      title: "Extracting data from HIS/EHR",
      summary: `Pulling structured records for diagnosis "${form.diagnosis}" and planned "${form.plannedProcedure}".`,
      details: [
        "Sources queried: ADT, CPOE, lab middleware, radiology PACS, scanned documents, consultant notes",
        chart
          ? `Coded problem list on chart: ${problemListClinicalString(chart)} — extraction rows are built only from indexed chart artefacts; BIND refs: ${paProfile.boundClauseRefs.slice(0, 8).join(", ")}${paProfile.boundClauseRefs.length > 8 ? "…" : ""}`
          : `Diagnosis on form: "${form.diagnosis}" — form-only fallback rows; BIND refs: ${paProfile.boundClauseRefs.slice(0, 8).join(", ")}${paProfile.boundClauseRefs.length > 8 ? "…" : ""}`,
        "Structured facts extracted from connected records:",
        ...extractedLines,
        `Reason-for-PA snippet used: "${form.reasonForPa.slice(0, 90)}${form.reasonForPa.length > 90 ? "..." : ""}"`,
      ],
    },
  ];
}

/** Turn raw extraction lines into readable paragraphs (no bullet styling). */
function linesToProseParagraphs(lines: string[]): string {
  return lines
    .map((line) => {
      let t = line.trim();
      if (!t) return "";
      const extracted = t.match(/^Extracted ·\s*([^:]+):\s*(.+?)\s*←\s*(.+)$/);
      if (extracted) {
        const [, label, value, source] = extracted;
        return `${label.trim()} is recorded as “${value.trim()}”, sourced from ${source.trim()}.`;
      }
      t = t.replace(/^→\s*/, "");
      if (/^BIND\s+\S+/.test(t)) {
        t = t.replace(/^BIND\s+(\S+)\s+—\s*(.+)$/, "Clause $1 requires that $2");
      }
      if (!/[.!?]$/.test(t)) t += ".";
      return t;
    })
    .filter(Boolean)
    .join("\n\n");
}

function buildRelevantDetailsProse(
  chart: EhrPatient | null,
  form: FormState,
  parsingLines: string[],
  insurer: string,
): string {
  const blocks: string[] = [];
  if (chart) {
    blocks.push(
      `The mock hospital information system holds a consolidated in-patient chart for ${chart.name} (${chart.age} years old, ${chart.sex}), admitted on ${chart.admissionDate} under ${chart.ward}. Attending responsibility is attributed to ${chart.attendingPhysician}. Working problems on the chart (with ICD-10-CM codes) read: ${problemListClinicalString(chart)}.`,
    );
    const docSnippets = chart.documents
      .slice(0, 4)
      .map((d) => `On ${d.effectiveDate}, ${d.title} summarises: ${d.summary}`)
      .join(" ");
    blocks.push(
      `Across this episode NeMo indexed ${chart.documents.length} documents and ${chart.labs.length} laboratory panels. Representative extracts include ${docSnippets || "standard intake documentation tied to the admission."}`,
    );
    if (chart.labs[0]) {
      blocks.push(
        `The latest structured laboratory work (${chart.labs[0].panel}, specimen dated ${chart.labs[0].collectedAt}) supports clinical narrative as follows: ${chart.labs[0].impression}.`,
      );
    }
    if (chart.specialistNotes[0]) {
      const n = chart.specialistNotes[0];
      blocks.push(
        `Specialty documentation (${n.specialty}, ${n.dated}) highlights: ${n.headline}${n.signed ? ", with a treating signature on file." : "."}`,
      );
    }
  } else {
    blocks.push(
      `Chart linkage was incomplete for this run, so NeMo anchored the narrative on the PA form: diagnosis “${form.diagnosis}”, planned ${form.plannedProcedure}, and the ${insurer} channel declared on the submission.`,
    );
  }
  if (parsingLines.length) {
    blocks.push(
      `Structured parsing for ${insurer} produced the following insurer-ready index (each line was normalised against recency and attachment policy before cross-check): ${linesToProseParagraphs(parsingLines)}`,
    );
  }
  return blocks.join("\n\n");
}

function Tick({ done }: { done: boolean }) {
  return (
    <span
      className={`inline-flex h-5 w-5 items-center justify-center rounded-full border text-xs transition-all ${
        done ? "border-emerald-300 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-white text-slate-300"
      }`}
    >
      ✓
    </span>
  );
}

type PipelineStep = {
  title: string;
  summary: string;
  /** Machine-oriented join of detail lines (technical trace / prose). */
  prose: string;
  /** Patient-readable story for this step; built from form + chart + detail lines. */
  humanNarrative: string;
  detailLines: string[];
};

/** Animated heading wrapper (no slash prefix). */
function ExtractionStreamHeading({
  text,
  className = "",
  labelClassName = "",
}: {
  text: string;
  className?: string;
  labelClassName?: string;
}) {
  const root = ["nemo-extraction-heading-root", className].filter(Boolean).join(" ");
  const label = ["nemo-extraction-heading-label", labelClassName].filter(Boolean).join(" ");
  return (
    <span className={root}>
      <span className={label}>{text}</span>
    </span>
  );
}

function buildSumUpConcerns(pipeline: PipelineStep[], form: FormState): string {
  const concernPattern =
    /\b(no|not|missing|mismatch|lapse|inactive|hold|blocked|exclude|denied|incomplete|absent|conflict|risk|flag)\b/i;
  const extractedHeadings = pipeline.map((s) => s.title).filter(Boolean);
  const concernCandidates: string[] = [];
  for (const step of pipeline) {
    for (const line of step.detailLines) {
      const readable = traceLineToReadable(line);
      if (readable && concernPattern.test(readable)) {
        concernCandidates.push(`${step.title}: ${readable}`);
      }
    }
  }
  const uniqueConcerns = Array.from(new Set(concernCandidates))
    .filter(
      (line) =>
        !/This is one continuous read-through|This recap is not an insurer decision|Chart and policy content for this run were loaded from GET \/api\/nemo\/run-context/i.test(
          line,
        ),
    )
    .slice(0, 6);
  const extractedPart = extractedHeadings.length
    ? extractedHeadings
    : "No extraction headings available";
  const concernPart = uniqueConcerns.length ? uniqueConcerns : [`No major concerns detected for ${form.patientName}`];
  const extractedLines = Array.isArray(extractedPart)
    ? extractedPart.map((h) => `- ${h}`).join("\n")
    : `- ${extractedPart}`;
  const concernBulletLines = concernPart.map((c) => `- ${c}`).join("\n");
  return `Extracted\n${extractedLines}\n\nConcerns\n${concernBulletLines}`;
}

type NemoRunContextPayload = {
  chart: EhrPatient | null;
  policyBank: PolicyDatabankEntry;
  insurerUsed: PrototypeInsurer;
  patients: EhrPatient[];
};

type JustificationResponse = {
  source?: string;
  letter?: string;
};

async function fetchNemoRunContext(uhid: string, insurer: PrototypeInsurer): Promise<NemoRunContextPayload | null> {
  const params = new URLSearchParams();
  if (uhid.trim()) params.set("uhid", uhid.trim());
  params.set("insurer", insurer);
  const res = await fetch(`/api/nemo/run-context?${params}`, { credentials: "include" });
  if (!res.ok) return null;
  return (await res.json()) as NemoRunContextPayload;
}

async function generatePhysicianJustification(payload: {
  patientName: string;
  policyNumber: string;
  diagnosis: string;
  procedure: string;
  reasonForPa: string;
  attendingPhysician?: string;
  uhid?: string;
  insurerName?: string;
}): Promise<string | null> {
  try {
    const res = await fetch("/api/ai/justification", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as JustificationResponse;
    const letter = typeof data.letter === "string" ? data.letter.trim() : "";
    return letter.length > 0 ? letter : null;
  } catch {
    return null;
  }
}

function traceLineToReadable(line: string): string {
  const t = line.trim();
  if (!t) return "";
  return linesToProseParagraphs([t]);
}

function ReviewEligibilityStepCard({
  step,
  status,
  stepIndex,
  totalSteps,
  onDetailToggle,
}: {
  step: PipelineStep;
  status: "done" | "current";
  stepIndex: number;
  totalSteps: number;
  onDetailToggle?: (open: boolean) => void;
}) {
  const sourceReadItems = useMemo(
    () => [
      { label: "Prescriptions", icon: "Rx" },
      { label: "Imaging", icon: "IMG" },
      { label: "Labs", icon: "LAB" },
      { label: "Insurance policies", icon: "POL" },
      { label: "PubMed", icon: "PM" },
    ],
    [],
  );
  const [showDetail, setShowDetail] = useState(false);
  useEffect(() => {
    onDetailToggle?.(showDetail);
    return () => onDetailToggle?.(false);
  }, [onDetailToggle, showDetail]);

  const [phase, setPhase] = useState<"question" | "sub" | "answer">("question");
  const [visibleSubs, setVisibleSubs] = useState(0);
  const [subPhase, setSubPhase] = useState<"question" | "answer" | "interpretation">("question");
  const [subFading, setSubFading] = useState(false);
  const [mainAnswerVisible, setMainAnswerVisible] = useState(false);
  const [subFlowEnabled, setSubFlowEnabled] = useState(false);
  const subExtractions = useMemo(
    () =>
      step.detailLines
        .map((x) => traceLineToReadable(x))
        .filter((x) => x.trim().length > 0)
        .slice(0, 3),
    [step.detailLines],
  );
  const subCards = useMemo(
    () =>
      subExtractions.map((line, i) => {
        const evidenceFocus = line.length > 150 ? `${line.slice(0, 147)}...` : line;
        const evidenceNorm = line.toLowerCase();
        const titleNorm = step.title.trim().toLowerCase();
        const isPolicyActive = titleNorm.includes("policy active");
        const isPolicyData = titleNorm.includes("reading insurer policy data");
        const isBasicData = titleNorm.includes("extracting data from his/ehr");
        const hasNegativeSignal =
          /\b(not|missing|mismatch|lapse|inactive|hold|blocked|exclude|denied|incomplete|absent|conflict)\b/.test(
            evidenceNorm,
          );
        const hasPositiveSignal =
          /\b(active|matched|present|available|documented|returned active|consistent|on file|eligible)\b/.test(
            evidenceNorm,
          );
        const tone: "positive" | "negative" | "uncertain" = hasNegativeSignal
          ? "negative"
          : hasPositiveSignal
            ? "positive"
            : "uncertain";

        const answerForPolicyActive =
          tone === "negative"
            ? `This case shows a possible policy-side issue for this patient. The identifiers or eligibility trail may need one more check before relying on this checkpoint. What we found in the records: ${evidenceFocus}`
            : tone === "positive"
              ? `The available records support active and usable policy linkage for this patient in this run. Member and policy references are aligning in the extracted context. Supporting detail: ${evidenceFocus}`
              : `The records show some policy linkage, but the signal is not fully decisive from this single snippet. A reviewer can treat this as directionally supportive and verify final eligibility at submission. Observed detail: ${evidenceFocus}`;

        const answerForPolicyData =
          tone === "negative"
            ? `The policy text here suggests a potential limitation, missing condition, or exclusion risk for this diagnosis pathway. This does not automatically reject the case, but it means reviewer attention is needed before final submission. Relevant policy detail: ${evidenceFocus}`
            : tone === "positive"
              ? `The insurer policy content appears to provide usable guidance for this diagnosis and request context. It helps shape what should be included so the reviewer can evaluate the case clearly. Relevant policy detail: ${evidenceFocus}`
              : `The policy content is partially informative here, but not fully definitive on its own. It still provides context for how to frame the request and what supporting items to emphasize. Policy snippet used: ${evidenceFocus}`;

        const answerForBasicData =
          tone === "negative"
            ? `Some essential case information appears weak or incomplete in this snippet, which can reduce submission clarity. The packet may still move forward, but this point should be cleaned up so the reviewer gets a complete story. Data observed: ${evidenceFocus}`
            : tone === "positive"
              ? `The core patient and clinical details in this snippet are usable for a prior-authorization packet. This supports building a clear submission narrative with enough context for reviewer understanding. Data observed: ${evidenceFocus}`
              : `This snippet provides useful patient context, though it is not fully conclusive by itself. Combined with the other extracted details, it can still support a coherent submission package. Data observed: ${evidenceFocus}`;

        return {
          question:
            isPolicyActive
              ? i === 0
                ? "Is this policy number active and mapped to this patient?"
                : i === 1
                  ? "Does UHID/member mapping match insurer records without mismatch?"
                  : i === 2
                    ? "Is there any hold, lapse, or route issue blocking eligibility?"
                    : "Do policy identifiers remain consistent across chart and form?"
              : isPolicyData
                ? i === 0
                  ? "Does this insurer policy include diagnosis-specific guidance?"
                  : i === 1
                    ? "Are there admission or procedure conditions we must satisfy?"
                    : i === 2
                      ? "Do waiting period or exclusion clauses affect this case?"
                      : "Are required attachments specified for this diagnosis?"
                : isBasicData
                  ? i === 0
                    ? "Do we have core demographic identity fields for submission?"
                    : i === 1
                      ? "Are diagnosis and planned procedure clearly documented?"
                      : i === 2
                        ? "Do chart records include labs/imaging/notes for support?"
                        : "Is the reason-for-PA complete enough for insurer review?"
                  : i === 0
                    ? `What is the strongest evidence for "${step.title}"?`
                    : i === 1
                      ? `Which rule condition is being satisfied for "${step.title}"?`
                      : i === 2
                        ? `Is the timeline valid for "${step.title}"?`
                        : `What corroborates "${step.title}"?`,
          discovered: evidenceFocus,
          answer:
            isPolicyActive
              ? answerForPolicyActive
              : isPolicyData
                ? answerForPolicyData
                : isBasicData
                  ? answerForBasicData
                  : tone === "negative"
                    ? `This checkpoint shows a possible concern from the extracted records and should be reviewed with care. Supporting detail: ${evidenceFocus}`
                    : tone === "positive"
                      ? `This checkpoint is supported by the extracted case evidence in a reviewer-readable way. Supporting detail: ${evidenceFocus}`
                      : `This checkpoint is partially supported and should be read with the full case context. Supporting detail: ${evidenceFocus}`,
          interpretation:
            isPolicyActive
              ? i === 0
                ? "Policy appears active for this patient."
                : i === 1
                  ? "Identity and policy mapping look consistent."
                  : i === 2
                    ? "No blocking hold or lapse is evident."
                    : "Identifier consistency supports policy validity."
              : isPolicyData
                ? i === 0
                  ? "Diagnosis guidance is present in policy content."
                  : i === 1
                    ? "Procedure/admission conditions are identifiable."
                    : i === 2
                      ? "No exclusion conflict is dominant from this snippet."
                      : "Attachment expectations are clear for submission."
                : isBasicData
                  ? i === 0
                    ? "Core patient identity data is available."
                    : i === 1
                      ? "Diagnosis and procedure fields are usable."
                      : i === 2
                        ? "Supporting clinical records are present."
                        : "Reason-for-PA content is adequate."
                  : "This evidence supports the current checkpoint.",
        };
      }),
    [subExtractions, step.title],
  );
  const mainQuestion = useMemo(
    () => {
      const titleNorm = step.title.trim().toLowerCase();
      if (titleNorm.includes("policy active")) return "Is the patient's policy active with the insurer?";
      if (titleNorm.includes("reading insurer policy data")) {
        return "Does the insurer policy data have any guidelines and specifications regarding this patient's diagnosis?";
      }
      if (titleNorm.includes("extracting data from his/ehr")) {
        return "Does this patient have the basic patient data required to form a prior authorization package?";
      }
      return `What does this checkpoint confirm for "${step.title}"?`;
    },
    [step.title],
  );
  const mainInterpretation = useMemo(
    () =>
      subCards.length
        ? subCards.map((s, i) => `${i + 1}. ${s.interpretation}`).join(" ")
        : "NeMo compiles available evidence for this metric and forms a consolidated interpretation.",
    [subCards],
  );
  const mainAnswerLines = useMemo(
    () =>
      subCards.map((s) => {
        return `${s.interpretation} Extracted from: ${s.discovered}`;
      }),
    [subCards],
  );
  const humanExplainers = useMemo(
    () =>
      subExtractions.map((line, i) => ({
        what: line,
        why: i === 0
          ? "This is the primary signal NeMo is validating for this extraction metric."
          : i === 1
            ? "This supports the same decision from another chart/policy angle."
            : "This adds confidence and reduces ambiguity before the next metric.",
      })),
    [subExtractions],
  );

  useEffect(() => {
    let cancelled = false;
    async function animateFlow() {
      setPhase("question");
      setVisibleSubs(0);
      setSubPhase("question");
      setSubFading(false);
      setMainAnswerVisible(false);
      if (!subFlowEnabled) return;
      if (status !== "current") return;
      await sleep(800);
      setPhase("sub");
      for (let i = 1; i <= subCards.length; i++) {
        if (cancelled) return;
        setVisibleSubs(i);
        await sleep(500);
      }
      await sleep(500);
      setSubPhase("answer");
      await sleep(1200);
      setSubPhase("interpretation");
      await sleep(1400);
      setSubFading(true);
      await sleep(900);
      setVisibleSubs(0);
      setSubFading(false);
      await sleep(450);
      setPhase("answer");
      setMainAnswerVisible(true);
      await sleep(1800);
    }
    void animateFlow();
    return () => {
      cancelled = true;
    };
  }, [status, subCards.length, subFlowEnabled]);

  const fullExplanationPanel = (
    <div className="nemo-flow-panel mt-2 rounded-xl border border-violet-200/70 bg-violet-50/40 p-3.5 shadow-sm">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">What NeMo is extracting (human view)</p>
        <div className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-800">{step.humanNarrative}</div>
      </div>
      <div className="mt-4 border-t border-slate-200 pt-3">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Why these snippets matter</p>
        <div className="mt-2 space-y-2.5">
          {humanExplainers.map((item, i) => (
            <div
              key={i}
              className="rounded-lg border border-violet-200/70 bg-white px-3 py-2 text-sm leading-relaxed text-slate-800"
            >
              <p className="font-medium text-violet-900">Extracted</p>
              <p>{item.what}</p>
              <p className="mt-1 text-xs text-slate-600">Why: {item.why}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-4 border-t border-slate-200 pt-3">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Interpretation</p>
        <p className="mt-2 rounded-lg border border-violet-200/70 bg-white px-3 py-2 text-sm text-slate-800">{mainInterpretation}</p>
      </div>
    </div>
  );

  return (
    <div
      className={`nemo-premium-card relative mx-auto w-full max-w-4xl overflow-hidden rounded-2xl border px-6 py-6 transition-all duration-700 ease-out ${
        status === "current"
          ? "border-violet-300/70 bg-gradient-to-br from-violet-100 via-white to-indigo-100 shadow-xl shadow-violet-200/45"
          : "border-slate-200 bg-gradient-to-br from-slate-50 to-white"
      }`}
    >
      {!(status === "current" && phase === "sub") ? (
        <div className="flex flex-wrap items-center justify-between gap-2 transition-all duration-500 ease-out">
          <div className="space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-violet-700/80">Eligibility Metric</p>
            <h3 className="text-sm font-semibold leading-tight text-violet-950">{step.title}</h3>
          </div>
          <span className="shrink-0 rounded-full border border-violet-200 bg-white/90 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-violet-800">
            Metric {stepIndex + 1}/{totalSteps}
          </span>
        </div>
      ) : null}
      {!(status === "current" && phase === "sub") ? (
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-violet-100">
          {status === "current" ? (
            <div className="nemo-metric-progress-active h-full rounded-full bg-gradient-to-r from-violet-500 via-indigo-500 to-sky-500" />
          ) : (
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 via-indigo-500 to-sky-500 transition-all duration-700"
              style={{ width: `${Math.max(8, Math.round(((stepIndex + 1) / Math.max(1, totalSteps)) * 100))}%` }}
            />
          )}
        </div>
      ) : null}
      <div className={`${status === "current" && phase === "sub" ? "mt-0" : "mt-3"} space-y-3`}>
        {status === "current" && phase === "sub" ? (
          <div className="space-y-3">
            {subCards.slice(0, Math.min(2, visibleSubs)).map((item, i) => (
              subPhase === "question" ? (
                <div
                  key={`top-pill-${i}-${item.discovered.slice(0, 18)}`}
                  className={`w-fit max-w-[82%] ${i % 2 === 0 ? "nemo-subq-glide-in-right" : "nemo-subq-glide-in-left"} ${
                    subFading ? "opacity-0 transition-opacity duration-[3000ms]" : "opacity-100"
                  }`}
                  style={{ animationDelay: `${i * 180}ms`, marginLeft: `${4 + i * 11}%` }}
                >
                  <div className="inline-flex items-center rounded-full border border-violet-300 bg-violet-50 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-violet-900 shadow-sm">
                    <p className="truncate">Sub-question {i + 1}: {item.question}</p>
                  </div>
                </div>
              ) : (
                <div
                  key={`top-card-${i}-${item.discovered.slice(0, 18)}`}
                  className={`w-[94%] rounded-2xl border border-violet-200/90 bg-white px-4 py-2.5 text-[13px] text-slate-800 shadow-md transition-all duration-700 ease-out ${
                    i % 2 === 0 ? "nemo-subq-glide-in-right" : "nemo-subq-glide-in-left"
                  } ${subFading ? "opacity-0 transition-opacity duration-[3000ms]" : "opacity-100"}`}
                  style={{ animationDelay: `${i * 180}ms`, marginLeft: `${3 + i * 8}%` }}
                >
                  <div className="inline-flex max-w-full items-center rounded-full border border-violet-300 bg-violet-50 px-2.5 py-1">
                    <p className="truncate text-[11px] font-semibold tracking-wide text-violet-900">Sub-question {i + 1}: {item.question}</p>
                  </div>
                  <div className="relative mt-2 min-h-[4.25rem]">
                    <p
                      className={`absolute inset-0 rounded-md border border-violet-200 bg-violet-50/60 px-2 py-1.5 text-[11px] transition-all duration-1000 ease-out ${
                        subPhase === "answer" ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-1"
                      }`}
                    >
                      {item.answer}
                    </p>
                    <p
                      className={`absolute inset-0 rounded-md border border-violet-300 bg-white px-2 py-1.5 text-[11px] transition-all duration-1000 ease-out ${
                        subPhase === "interpretation" ? "opacity-100 translate-y-0" : "opacity-0 translate-y-1"
                      }`}
                    >
                      Interpretation: {item.interpretation}
                    </p>
                  </div>
                </div>
              )
            ))}
          </div>
        ) : null}
        <button
          type="button"
          onClick={() => {
            if (status === "current") setSubFlowEnabled(true);
          }}
          className={`rounded-xl border border-violet-300/70 bg-white/95 px-4 py-3 text-left text-sm leading-relaxed text-violet-950 shadow-[0_8px_30px_-18px_rgba(109,40,217,0.8)] transition-transform duration-700 hover:border-violet-400 ${
            phase === "question" ? "translate-x-0" : "translate-x-3"
          }`}
        >
          {mainQuestion}
        </button>
        {status === "current" && phase === "question" ? (
          <div className="rounded-xl border border-violet-200/70 bg-white/85 px-3 py-2 shadow-sm">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-violet-800">Reading now</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {sourceReadItems.map((item, i) => (
                <div
                  key={item.label}
                  className="nemo-reading-chip inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-[linear-gradient(90deg,#f5f3ff,#ede9fe,#f5f3ff)] px-2.5 py-1 text-[11px] text-violet-900 transition-all duration-500 ease-out"
                  style={{ animationDelay: `${i * 180}ms` }}
                >
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full border border-violet-300 bg-white px-1 text-[9px] font-semibold text-violet-700">
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
            {!subFlowEnabled ? (
              <p className="mt-2 text-[11px] font-medium text-violet-700">Click the main question to open sub-questions.</p>
            ) : null}
          </div>
        ) : null}
        {status === "current" && phase === "sub" ? (
          <div className="space-y-3">
            {subCards.slice(2, visibleSubs).map((item, idx) => {
              const i = idx + 2;
              return (
                subPhase === "question" ? (
                  <div
                    key={`bottom-pill-${i}-${item.discovered.slice(0, 18)}`}
                    className={`w-fit max-w-[82%] ${idx % 2 === 0 ? "nemo-subq-glide-in-left" : "nemo-subq-glide-in-right"} ${
                      subFading ? "opacity-0 transition-opacity duration-[3000ms]" : "opacity-100"
                    }`}
                    style={{ animationDelay: `${idx * 180}ms`, marginLeft: `${idx % 2 === 0 ? 18 : 2}%` }}
                  >
                    <div className="inline-flex items-center rounded-full border border-violet-300 bg-violet-50 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-violet-900 shadow-sm">
                      <p className="truncate">Sub-question {i + 1}: {item.question}</p>
                    </div>
                  </div>
                ) : (
                  <div
                    key={`bottom-card-${i}-${item.discovered.slice(0, 18)}`}
                    className={`w-[94%] rounded-2xl border border-violet-200/90 bg-white px-4 py-2.5 text-[13px] text-slate-800 shadow-md transition-all duration-700 ease-out ${
                      idx % 2 === 0 ? "nemo-subq-glide-in-left" : "nemo-subq-glide-in-right"
                    } ${subFading ? "opacity-0 transition-opacity duration-[3000ms]" : "opacity-100"}`}
                    style={{ animationDelay: `${idx * 180}ms`, marginLeft: `${idx % 2 === 0 ? 6 : 1}%` }}
                  >
                    <div className="inline-flex max-w-full items-center rounded-full border border-violet-300 bg-violet-50 px-2.5 py-1">
                      <p className="truncate text-[11px] font-semibold tracking-wide text-violet-900">Sub-question {i + 1}: {item.question}</p>
                    </div>
                    <div className="relative mt-2 min-h-[4.25rem]">
                      <p
                        className={`absolute inset-0 rounded-md border border-violet-200 bg-violet-50/60 px-2 py-1.5 text-[11px] transition-all duration-1000 ease-out ${
                          subPhase === "answer" ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-1"
                        }`}
                      >
                        {item.answer}
                      </p>
                      <p
                        className={`absolute inset-0 rounded-md border border-violet-300 bg-white px-2 py-1.5 text-[11px] transition-all duration-1000 ease-out ${
                          subPhase === "interpretation" ? "opacity-100 translate-y-0" : "opacity-0 translate-y-1"
                        }`}
                      >
                        Interpretation: {item.interpretation}
                      </p>
                    </div>
                  </div>
                )
              );
            })}
          </div>
        ) : null}
      </div>
      {phase === "answer" ? (
        <div
          className={`mt-3 rounded-lg border border-violet-300 bg-gradient-to-br from-white to-violet-50 px-3 py-2 text-sm text-slate-800 shadow-[0_12px_32px_-20px_rgba(79,70,229,0.8)] transition-all duration-[1800ms] ${
            mainAnswerVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
          }`}
        >
          <ul className="mt-2 grid gap-1.5 text-xs">
            {mainAnswerLines.map((line, i) => (
              <li key={`${i}-${line.slice(0, 16)}`} className="rounded-md border border-violet-200 bg-violet-50/60 px-2 py-1 text-slate-800">
                {line}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {!(status === "current" && phase === "sub") && !showDetail ? (
        <button
          type="button"
          onClick={() => setShowDetail(true)}
          className="mt-3 text-[11px] font-medium text-violet-700 underline decoration-violet-300 underline-offset-2 hover:text-violet-900"
        >
          View extraction detail
        </button>
      ) : !(status === "current" && phase === "sub") ? (
        <div className="mt-1.5">
          {fullExplanationPanel}
          <button
            type="button"
            onClick={() => setShowDetail(false)}
            className="mt-2 text-[11px] font-medium text-slate-600 underline underline-offset-2 hover:text-slate-900"
          >
            Collapse detail
          </button>
        </div>
      ) : null}
    </div>
  );
}

function failureGuideFullText(guide: NoFailureGuide, rowSource: string): string {
  const head = rowSource.trim() ? `${rowSource.trim()}\n\n` : "";
  return `${head}${[guide.what, guide.why, guide.how, guide.toFix].join("\n\n")}`;
}

function EligibilityQuestionRow({
  requirement: r,
  onRemediateNo,
  onDetailToggle,
}: {
  requirement: Requirement;
  onRemediateNo: (id: string) => void;
  onDetailToggle?: (id: string, open: boolean) => void;
}) {
  const [phase, setPhase] = useState<"question" | "sub" | "answer">("question");
  const [visibleSubs, setVisibleSubs] = useState(0);
  const [subPhase, setSubPhase] = useState<"question" | "answer" | "interpretation">("question");
  const [subFading, setSubFading] = useState(false);
  const [mainAnswerVisible, setMainAnswerVisible] = useState(false);
  const [subFlowEnabled, setSubFlowEnabled] = useState(false);
  const [noDetailOpen, setNoDetailOpen] = useState(false);
  const [yesDetailOpen, setYesDetailOpen] = useState(false);
  const detailOpen = noDetailOpen || yesDetailOpen;
  const sourceReadItems = useMemo(
    () => [
      { label: "Prescriptions", icon: "Rx" },
      { label: "Imaging", icon: "IMG" },
      { label: "Labs", icon: "LAB" },
      { label: "Insurance policies", icon: "POL" },
      { label: "PubMed", icon: "PM" },
    ],
    [],
  );
  const subSignals = useMemo(() => {
    const chunks = r.source
      .split(/[.;]\s+/)
      .map((x) => x.trim())
      .filter(Boolean)
      .slice(0, 3);
    return chunks.length ? chunks : ["Reading chart fields", "Matching insurer threshold", "Scoring pass/fail outcome"];
  }, [r.source]);
  const subCards = useMemo(
    () =>
      subSignals.map((signal, i) => {
        const t = signal.toLowerCase();
        const negative = /\b(not|missing|mismatch|inactive|hold|blocked|exclude|denied|incomplete)\b/.test(t);
        const positive = /\b(active|matched|present|available|documented|consistent)\b/.test(t);
        const tone: "negative" | "positive" | "uncertain" = negative ? "negative" : positive ? "positive" : "uncertain";
        return {
          question:
            i === 0
              ? "Which chart evidence most directly supports this cross-check?"
              : i === 1
                ? "Does insurer policy language support this same point?"
                : "Are there any conflicts that could invalidate this check?",
          answer:
            tone === "negative"
              ? `This snippet suggests a possible issue: ${signal}. A reviewer should resolve this before relying on an automatic pass.`
              : tone === "positive"
                ? `This snippet supports the check: ${signal}. It aligns with what a reviewer expects for this requirement.`
                : `This snippet is directionally useful but not fully conclusive by itself: ${signal}.`,
          interpretation:
            tone === "negative"
              ? "This sub-check introduces a concern that may need correction."
              : tone === "positive"
                ? "This sub-check supports the final cross-check decision."
                : "This sub-check is neutral and should be interpreted with other evidence.",
        };
      }),
    [subSignals],
  );
  const isNo = r.stage === "answered" && r.answer === "no";
  const isYes = r.stage === "answered" && r.answer === "yes";
  const resultTone = isNo ? "border-rose-200 bg-rose-50/70 text-rose-900" : "border-violet-200 bg-violet-50/70 text-violet-900";
  const guide = r.failureGuide;
  const shortSource = r.source.trim().replace(/\s+/g, " ");

  useEffect(() => {
    let cancelled = false;
    async function runFlow() {
      setPhase("question");
      setVisibleSubs(0);
      setSubPhase("question");
      setSubFading(false);
      setMainAnswerVisible(false);
      if (r.stage === "question") return;
      if (r.stage === "loading") {
        if (!subFlowEnabled) return;
        setPhase("sub");
        for (let i = 1; i <= subCards.length; i++) {
          if (cancelled) return;
          setVisibleSubs(i);
          await sleep(350);
        }
        await sleep(450);
        setSubPhase("answer");
        await sleep(850);
        setSubPhase("interpretation");
        await sleep(900);
        setSubFading(true);
        await sleep(650);
        setVisibleSubs(0);
      }
      if (r.stage === "answered") {
        setPhase("answer");
        setMainAnswerVisible(true);
      }
    }
    void runFlow();
    return () => {
      cancelled = true;
    };
  }, [r.stage, subCards.length, subFlowEnabled]);

  useEffect(() => {
    onDetailToggle?.(r.id, detailOpen);
    return () => onDetailToggle?.(r.id, false);
  }, [detailOpen, onDetailToggle, r.id]);

  return (
    <li
      className={`nemo-premium-card rounded-xl border border-violet-200 bg-gradient-to-br from-violet-50/70 to-white px-4 py-3 text-sm transition-all duration-500 ${
        r.stage === "entering" ? "translate-y-2 opacity-0" : "translate-y-0 opacity-100"
      }`}
    >
      <div className="space-y-3">
        <button
          type="button"
          onClick={() => {
            if (r.stage === "loading" || r.stage === "answered") setSubFlowEnabled(true);
          }}
          className="w-full rounded-xl border border-violet-300/70 bg-white px-4 py-3 text-left text-sm leading-relaxed text-violet-950 shadow-[0_8px_28px_-18px_rgba(109,40,217,0.8)] hover:border-violet-400"
        >
          {r.question}
        </button>
        {phase === "question" ? (
          <div className="rounded-xl border border-violet-200/70 bg-white/85 px-3 py-2 shadow-sm">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-violet-800">Reading now</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {sourceReadItems.map((item, i) => (
                <div
                  key={item.label}
                  className="nemo-reading-chip inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-[linear-gradient(90deg,#f5f3ff,#ede9fe,#f5f3ff)] px-2.5 py-1 text-[11px] text-violet-900"
                  style={{ animationDelay: `${i * 180}ms` }}
                >
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full border border-violet-300 bg-white px-1 text-[9px] font-semibold text-violet-700">
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
            {(r.stage === "loading" || r.stage === "answered") && !subFlowEnabled ? (
              <p className="mt-2 text-[11px] font-medium text-violet-700">Click the question to open sub-questions.</p>
            ) : null}
          </div>
        ) : null}
        {phase === "sub" ? (
          <div className="space-y-3">
            {subCards.slice(0, visibleSubs).map((s, i) =>
              subPhase === "question" ? (
                <div
                  key={`sq-pill-${i}-${s.question.slice(0, 12)}`}
                  className={`w-fit max-w-[86%] rounded-full border border-violet-300 bg-violet-50 px-2.5 py-1 text-[11px] font-semibold text-violet-900 shadow-sm ${
                    i % 2 === 0 ? "nemo-subq-glide-in-right" : "nemo-subq-glide-in-left"
                  } ${subFading ? "opacity-0 transition-opacity duration-[2000ms]" : "opacity-100"}`}
                  style={{ marginLeft: `${i % 2 === 0 ? 5 : 16}%` }}
                >
                  {`Sub-question ${i + 1}: ${s.question}`}
                </div>
              ) : (
                <div
                  key={`sq-card-${i}-${s.question.slice(0, 12)}`}
                  className={`w-[95%] rounded-2xl border border-violet-200/90 bg-white px-4 py-2.5 text-[13px] text-slate-800 shadow-md ${
                    i % 2 === 0 ? "nemo-subq-glide-in-right" : "nemo-subq-glide-in-left"
                  } ${subFading ? "opacity-0 transition-opacity duration-[2000ms]" : "opacity-100"}`}
                  style={{ marginLeft: `${i % 2 === 0 ? 4 : 1}%` }}
                >
                  <div className="inline-flex max-w-full items-center rounded-full border border-violet-300 bg-violet-50 px-2.5 py-1">
                    <p className="truncate text-[11px] font-semibold tracking-wide text-violet-900">{`Sub-question ${i + 1}: ${s.question}`}</p>
                  </div>
                  <div className="relative mt-2 min-h-[4.25rem]">
                    <p
                      className={`absolute inset-0 rounded-md border border-violet-200 bg-violet-50/60 px-2 py-1.5 text-[11px] transition-all duration-1000 ease-out ${
                        subPhase === "answer" ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-1"
                      }`}
                    >
                      {s.answer}
                    </p>
                    <p
                      className={`absolute inset-0 rounded-md border border-violet-300 bg-white px-2 py-1.5 text-[11px] transition-all duration-1000 ease-out ${
                        subPhase === "interpretation" ? "opacity-100 translate-y-0" : "opacity-0 translate-y-1"
                      }`}
                    >
                      Interpretation: {s.interpretation}
                    </p>
                  </div>
                </div>
              ),
            )}
          </div>
        ) : null}
        {phase === "answer" ? (
          <div className={`rounded-md border px-2.5 py-2 text-xs ${resultTone} shadow-[0_12px_28px_-22px_rgba(15,23,42,0.8)] transition-all duration-[1400ms] ${mainAnswerVisible ? "opacity-100" : "opacity-0"}`}>
            <p className="font-semibold uppercase tracking-wide">Cross-check result: {isNo ? "failed" : "done"}</p>
            <p className="mt-1 text-[11px] leading-relaxed">{shortSource || "No additional trace text provided for this check."}</p>
            <ul className="mt-2 space-y-1">
              {subCards.map((s, i) => (
                <li key={`${i}-${s.interpretation.slice(0, 16)}`} className="rounded-md border border-violet-200 bg-white/70 px-2 py-1">
                  {s.interpretation}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
      {isYes && yesDetailOpen ? (
        <div className="mt-2 rounded-md border border-violet-200 bg-violet-50/80 p-3 text-sm text-slate-800">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-violet-900">What was collected and how</p>
            <button
              type="button"
              onClick={() => setYesDetailOpen(false)}
              className="shrink-0 text-xs font-medium text-violet-950 underline decoration-violet-300 underline-offset-2 hover:text-violet-950"
            >
              Hide
            </button>
          </div>
          {r.yesEvidence ? (
            <div className="mt-2 whitespace-pre-line leading-relaxed text-slate-800">{yesEvidenceFullText(r.yesEvidence)}</div>
          ) : null}
        </div>
      ) : null}
      {isNo && noDetailOpen ? (
        <div className="mt-2 rounded-md border border-rose-200 bg-rose-50/80 p-3 text-sm text-slate-800">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-rose-800">Full explanation</p>
            <button
              type="button"
              onClick={() => setNoDetailOpen(false)}
              className="shrink-0 text-xs font-medium text-rose-900 underline decoration-rose-300 underline-offset-2 hover:text-rose-950"
            >
              Hide
            </button>
          </div>
          {guide ? (
            <div className="mt-2 whitespace-pre-line leading-relaxed text-slate-800">{failureGuideFullText(guide, r.source)}</div>
          ) : null}
          <label className="mt-3 flex cursor-pointer flex-col gap-1 border-t border-rose-200/80 pt-3 text-sm font-medium text-rose-900">
            <span>Upload missing artefact (clears this check to yes)</span>
            <input
              type="file"
              className="text-xs font-normal text-slate-600 file:mr-2 file:rounded file:border-0 file:bg-rose-100 file:px-2 file:py-1 file:text-rose-900"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onRemediateNo(r.id);
                e.target.value = "";
              }}
            />
          </label>
        </div>
      ) : null}
      {r.stage === "answered" && isNo && !noDetailOpen ? (
        <button
          type="button"
          onClick={() => setNoDetailOpen(true)}
          className="mt-2 rounded-md border border-rose-300 bg-white px-2 py-1 text-xs font-medium text-rose-900 shadow-sm hover:bg-rose-50"
        >
          See why
        </button>
      ) : null}
      {r.stage === "answered" && isYes && !yesDetailOpen ? (
        <button
          type="button"
          onClick={() => setYesDetailOpen(true)}
          className="mt-2 rounded-md border border-violet-300 bg-white px-2 py-1 text-xs font-medium text-violet-900 shadow-sm hover:bg-violet-50"
        >
          See evidence
        </button>
      ) : null}
    </li>
  );
}

export default function NewCasePage() {
  const router = useRouter();

  useEffect(() => {
    void fetch("/api/auth/me", { credentials: "include" })
      .then((r) => r.json() as Promise<{ user: { role: string } | null }>)
      .then((d) => {
        if (d.user?.role === "doctor" || d.user?.role === "patient") router.replace("/dashboard");
      });
  }, [router]);

  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [phase, setPhase] = useState<"form" | "running" | "ready" | "review" | "letter" | "submitting">("form");
  const [requirements, setRequirements] = useState<Requirement[]>([]);
  const [crossCheckHasFailure, setCrossCheckHasFailure] = useState(false);
  const [icdCode, setIcdCode] = useState("K80.20");
  const [letterPreview, setLetterPreview] = useState("");
  const [letterTypedComplete, setLetterTypedComplete] = useState(false);
  const [attachmentUploads, setAttachmentUploads] = useState<Record<string, PaPhysicalAttachment[]>>({});
  const [runError, setRunError] = useState<string | null>(null);
  const crossCheckContinueRef = useRef<(() => void) | null>(null);
  const crossCheckOpenRowsRef = useRef<Set<string>>(new Set());
  const extractionDetailOpenRef = useRef(false);
  const [flowPaused, setFlowPaused] = useState(false);
  const flowPausedRef = useRef(false);

  const [nemoContext, setNemoContext] = useState<NemoRunContextPayload | null>(null);
  const patientOptions = useMemo(() => {
    const rows = nemoContext?.patients ?? [];
    return [...rows].sort((a, b) => a.name.localeCompare(b.name));
  }, [nemoContext?.patients]);

  function choosePatientByUhid(uhid: string) {
    const pick = patientOptions.find((p) => p.uhid === uhid);
    if (!pick) {
      setForm((prev) => ({ ...prev, patientName: "", uhid }));
      return;
    }
    const merged = mergeEhrIntoPaFormSlice(form, pick);
    setForm({ ...merged, patientName: pick.name, uhid: pick.uhid });
    if (nemoContext?.policyBank) {
      setIcdCode(
        buildDynamicPaProfile(nemoContext.policyBank, merged.diagnosis, merged.plannedProcedure, pick, merged).icdHint,
      );
    }
    setRunError(null);
  }

  useEffect(() => {
    let cancelled = false;
    const t = window.setTimeout(() => {
      void (async () => {
        const data = await fetchNemoRunContext(form.uhid, form.insurerName);
        if (cancelled || !data) return;
        setNemoContext(data);
        const uid = form.uhid.trim();
        if (uid && data.chart?.uhid === uid && data.insurerUsed !== form.insurerName) {
          setForm((prev) => ({
            ...prev,
            insurerName: data.insurerUsed,
            tpaName: defaultTpaForInsurer(data.insurerUsed),
          }));
        }
      })();
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [form.uhid, form.insurerName]);

  type ExtractionFlowPhase =
    | "idle"
    | "preview_case"
    | "review_eligibility"
    | "cross_check"
    | "relevant_details"
    | "extraction_finished";

  const [extractionFlowPhase, setExtractionFlowPhase] = useState<ExtractionFlowPhase>("idle");
  const [extractionPipeline, setExtractionPipeline] = useState<PipelineStep[]>([]);
  const [extractionStepIndex, setExtractionStepIndex] = useState(-1);
  const [relevantDetailsProse, setRelevantDetailsProse] = useState("");
  const [crossCheckExtractionSummary, setCrossCheckExtractionSummary] = useState("");
  const [crossCheckSummaryVisible, setCrossCheckSummaryVisible] = useState(false);

  const syncFlowPauseState = useCallback(() => {
    const paused = extractionDetailOpenRef.current || crossCheckOpenRowsRef.current.size > 0;
    flowPausedRef.current = paused;
    setFlowPaused(paused);
  }, []);

  const handleExtractionDetailToggle = useCallback(
    (open: boolean) => {
      extractionDetailOpenRef.current = open;
      syncFlowPauseState();
    },
    [syncFlowPauseState],
  );

  const handleCrossCheckDetailToggle = useCallback(
    (id: string, open: boolean) => {
      if (open) crossCheckOpenRowsRef.current.add(id);
      else crossCheckOpenRowsRef.current.delete(id);
      syncFlowPauseState();
    },
    [syncFlowPauseState],
  );

  const waitIfFlowPaused = useCallback(async () => {
    while (flowPausedRef.current) {
      await sleep(200);
    }
  }, []);

  const sleepWithFlowPause = useCallback(
    async (ms: number) => {
      let remaining = ms;
      while (remaining > 0) {
        await waitIfFlowPaused();
        const tick = Math.min(200, remaining);
        await sleep(tick);
        remaining -= tick;
      }
    },
    [waitIfFlowPaused],
  );

  const draftPaPackage = useMemo(
    () =>
      buildPaSubmissionDetail({
        id: "LOCAL-DRAFT",
        ref: "Draft — not filed",
        submittedAt: new Date().toLocaleString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
        status:
          phase === "letter" && letterTypedComplete
            ? "Ready for physician sign-off routing"
            : phase === "letter"
              ? "Generating physician justification"
              : "Human review — PA packet",
        treatingPhysicianName: nemoContext?.chart?.attendingPhysician,
        patientName: form.patientName,
        age: form.age,
        gender: form.gender,
        uhid: form.uhid,
        diagnosis: form.diagnosis,
        reasonForPa: form.reasonForPa,
        insurerName: form.insurerName,
        policyNumber: form.policyNumber,
        tpaName: form.tpaName,
        plannedProcedure: form.plannedProcedure,
        icd10: icdCode,
        attachmentUploads,
        justificationLetter:
          letterPreview.trim().length > 0
            ? letterPreview
            : "Not generated yet. Use “Generate physician justification” to produce Section 9 (clinical justification) for insurer review.",
      }),
    [
      attachmentUploads,
      form,
      icdCode,
      letterPreview,
      phase,
      letterTypedComplete,
      nemoContext?.chart?.attendingPhysician,
    ],
  );

  const totalAttachedFiles = useMemo(
    () => Object.values(attachmentUploads).reduce((sum, files) => sum + files.length, 0),
    [attachmentUploads],
  );

  function addAttachmentFiles(label: string, fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const incoming: PaPhysicalAttachment[] = Array.from(fileList).map((file) => ({
      name: file.name,
      mimeType: file.type || "application/octet-stream",
      sizeBytes: file.size,
      uploadedAt: new Date().toISOString(),
    }));
    setAttachmentUploads((prev) => {
      const existing = prev[label] ?? [];
      const merged = [...existing];
      for (const next of incoming) {
        if (!merged.some((x) => x.name === next.name && x.sizeBytes === next.sizeBytes)) merged.push(next);
      }
      return { ...prev, [label]: merged };
    });
  }

  function removeAttachmentFile(label: string, fileName: string) {
    setAttachmentUploads((prev) => {
      const current = prev[label] ?? [];
      const next = current.filter((f) => f.name !== fileName);
      if (next.length === 0) {
        const copy = { ...prev };
        delete copy[label];
        return copy;
      }
      return { ...prev, [label]: next };
    });
  }

  function remediateCrossCheck(id: string) {
    setRequirements((prev) => {
      const next = prev.map((r) => {
        if (r.id !== id || r.answer !== "no") return r;
        const patched = {
          ...r,
          answer: "yes" as const,
          failureGuide: undefined,
          source: "Supporting document ingested; criterion passes on replay.",
        };
        const yesEvidence = buildYesEvidenceGuide(form, patched);
        return yesEvidence ? { ...patched, yesEvidence } : patched;
      });
      setCrossCheckHasFailure(next.some((x) => x.answer === "no"));
      return next;
    });
  }

  useEffect(() => {
    if (phase !== "running" || extractionFlowPhase !== "extraction_finished") return;
    if (crossCheckHasFailure) return;
    const t = window.setTimeout(() => {
      setExtractionFlowPhase("idle");
      setExtractionStepIndex(-1);
      setPhase("ready");
    }, 900);
    return () => window.clearTimeout(t);
  }, [phase, extractionFlowPhase, crossCheckHasFailure]);

  async function runNemo() {
    setRunError(null);
    if (!form.uhid.trim()) {
      setRunError("Select a patient or enter a hospital ID, then continue.");
      return;
    }
    let formForRun: FormState = { ...form };

    setPhase("running");
    setRequirements([]);
    setLetterPreview("");
    setLetterTypedComplete(false);
    setExtractionFlowPhase("idle");
    setExtractionPipeline([]);
    setExtractionStepIndex(-1);
    setRelevantDetailsProse("");
    setCrossCheckExtractionSummary("");
    setCrossCheckSummaryVisible(false);
    crossCheckContinueRef.current = null;
    crossCheckOpenRowsRef.current.clear();
    extractionDetailOpenRef.current = false;
    flowPausedRef.current = false;
    setFlowPaused(false);
    setAttachmentUploads({});

    try {
      const lookup = formForRun.uhid.trim();

      const ctxPayload = await fetchNemoRunContext(lookup, formForRun.insurerName);
      if (!ctxPayload) {
        setRunError("Could not load the mock EHR and policy databank from the server. Sign in and try again.");
        setPhase("form");
        return;
      }
      setNemoContext(ctxPayload);

      const chart = ctxPayload.chart;
      const policyBank = ctxPayload.policyBank;
      if (chart) {
        formForRun = mergeEhrIntoPaFormSlice(formForRun, chart);
        setForm(formForRun);
        const autoIcd = buildDynamicPaProfile(
          policyBank,
          formForRun.diagnosis,
          formForRun.plannedProcedure,
          chart,
          formForRun,
        ).icdHint;
        setIcdCode(
          autoIcd,
        );
        setAttachmentUploads(buildAutoAttachmentUploads(chart, formForRun, autoIcd));
      } else {
        setAttachmentUploads(buildAutoAttachmentUploads(null, formForRun, icdCode));
      }

      if (lookup && !chart) {
        setRunError("Patient not found. Data to create PA missing. Please update EHR");
        setPhase("form");
        return;
      }

      await sleepWithFlowPause(500);

      setExtractionFlowPhase("preview_case");
      await sleepWithFlowPause(PREVIEW_EXTRACTED_CASE_MS);

      const chartRow = chart;
      const policyRoll = rollPolicyReadingRoll(formForRun, policyBank);
      const stepActivity = buildExtractionActivities(formForRun, policyBank, policyRoll, chartRow);
      const pipeline: PipelineStep[] = stepActivity.map((s) => {
        let prose = linesToProseParagraphs(s.details);
        if (s.policyConcern) {
          prose += `\n\nDesk review flag — ${s.policyConcern.title}: ${s.policyConcern.discrepancy}`;
        }
        const humanNarrative = buildHumanEligibilityStepNarrative(
          s.title,
          formForRun,
          chartRow,
          policyBank,
          s.details,
          s.policyConcern,
        );
        return {
          title: s.title,
          summary: s.summary,
          prose,
          humanNarrative,
          detailLines: [...s.details],
        };
      });
      setExtractionPipeline(pipeline);

      const paProfile = buildDynamicPaProfile(
        policyBank,
        formForRun.diagnosis,
        formForRun.plannedProcedure,
        chartRow,
        formForRun,
      );
      const { parsingLines } = buildExtractionFromChart(chartRow, formForRun, {
        formOnlyFallbackRows: paProfile.formOnlyFallbackRows,
        boundClauseRefs: paProfile.boundClauseRefs,
      });
      setRelevantDetailsProse(
        buildRelevantDetailsProse(chartRow, formForRun, parsingLines, formForRun.insurerName),
      );

      setExtractionFlowPhase("review_eligibility");
      for (let i = 0; i < pipeline.length; i++) {
        await waitIfFlowPaused();
        setExtractionStepIndex(i);
        await sleepWithFlowPause(EXTRACTION_REVIEW_STEP_MS);
      }

      setCrossCheckExtractionSummary(buildSumUpConcerns(pipeline, formForRun));
      setCrossCheckSummaryVisible(true);
      setExtractionFlowPhase("cross_check");
      await new Promise<void>((resolve) => {
        crossCheckContinueRef.current = () => {
          crossCheckContinueRef.current = null;
          resolve();
        };
      });
      setCrossCheckSummaryVisible(false);

      let dynamicQa: Omit<Requirement, "stage">[] = [];
      try {
        const res = await fetch("/api/pa/eligibility", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            uhid: formForRun.uhid,
            patientName: formForRun.patientName,
            insurerName: formForRun.insurerName,
            diagnosis: formForRun.diagnosis,
            plannedProcedure: formForRun.plannedProcedure,
            reasonForPa: formForRun.reasonForPa,
            physicianJustification: letterPreview.trim(),
            policyNumber: formForRun.policyNumber,
          }),
        });
        const data = (await res.json()) as {
          checks?: { id: string; question: string; answer: "yes" | "no"; source: string }[];
          error?: string;
        };
        if (res.ok && Array.isArray(data.checks) && data.checks.length > 0) {
          const rows: Omit<Requirement, "stage" | "failureGuide">[] = data.checks.map((c) => ({
            id: c.id,
            question: c.question,
            answer: c.answer,
            source: c.source,
          }));
          dynamicQa = attachCrossCheckGuides(formForRun, rows, chartRow);
        } else {
          dynamicQa = buildEligibilityQuestions(formForRun, chartRow);
        }
      } catch {
        dynamicQa = buildEligibilityQuestions(formForRun, chartRow);
      }

      const hasNo = dynamicQa.some((q) => q.answer === "no");
      setCrossCheckHasFailure(hasNo);
      for (const item of dynamicQa) {
        await waitIfFlowPaused();
        setRequirements((prev) => [...prev, { ...item, stage: "entering" }]);
        await sleepWithFlowPause(220);
        await waitIfFlowPaused();
        setRequirements((prev) => prev.map((r) => (r.id === item.id ? { ...r, stage: "question" } : r)));
        await sleepWithFlowPause(1400);
        await waitIfFlowPaused();
        setRequirements((prev) => prev.map((r) => (r.id === item.id ? { ...r, stage: "loading" } : r)));
        await sleepWithFlowPause(2200);
        await waitIfFlowPaused();
        setRequirements((prev) => prev.map((r) => (r.id === item.id ? { ...r, stage: "answered" } : r)));
        await sleepWithFlowPause(1100);
      }

      await sleepWithFlowPause(1000);
      setExtractionFlowPhase("relevant_details");
      await sleepWithFlowPause(RELEVANT_DETAILS_HOLD_MS);

      setExtractionFlowPhase("extraction_finished");
    } catch (e) {
      console.error(e);
      setRunError(
        "NeMo hit an error while running the simulation. Reload and try again — insurer must be Star Health or HDFC Ergo for this prototype.",
      );
      setPhase("form");
      setExtractionFlowPhase("idle");
      setExtractionPipeline([]);
      setExtractionStepIndex(-1);
      setRequirements([]);
      setCrossCheckSummaryVisible(false);
      crossCheckContinueRef.current = null;
      crossCheckOpenRowsRef.current.clear();
      extractionDetailOpenRef.current = false;
      flowPausedRef.current = false;
      setFlowPaused(false);
    }
  }

  async function finalizeCase() {
    const res = await fetch("/api/ai/icd", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ diagnosis: form.diagnosis, procedure: form.plannedProcedure, comorbidities: [] }),
    });
    let code: string | undefined;
    if (res.ok) {
      const data = (await res.json()) as { data?: { primary?: { code?: string } } };
      code = data?.data?.primary?.code;
    }
    setIcdCode(
      typeof code === "string"
        ? code
        : buildDynamicPaProfile(
              getPolicyBank(coerceInsurerName(form.insurerName)),
              form.diagnosis,
              form.plannedProcedure,
              null,
              form,
            ).icdHint,
    );
    setPhase("review");
  }

  async function writeJustificationLetter() {
    setPhase("letter");
    setLetterTypedComplete(false);
    setLetterPreview("");
    const fallback = buildJustificationLetter(form, icdCode, nemoContext?.chart ?? null, requirements);
    const aiDraft = await generatePhysicianJustification({
      patientName: form.patientName,
      policyNumber: form.policyNumber,
      diagnosis: form.diagnosis,
      procedure: form.plannedProcedure,
      reasonForPa: form.reasonForPa,
      attendingPhysician: nemoContext?.chart?.attendingPhysician,
      insurerName: form.insurerName,
      uhid: form.uhid,
    });
    const full = aiDraft ?? fallback;
    for (let i = 1; i <= full.length; i++) {
      setLetterPreview(full.slice(0, i));
      await sleep(10);
    }
    setLetterTypedComplete(true);
  }

  async function sendToTreatingPhysician() {
    setPhase("submitting");
    await sleep(2200);
    await sendPaCase();
  }

  async function sendPaCase() {
    const now = new Date();
    const id = `PA${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}`;
    const submittedAt = now.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
    const justification = letterPreview.trim() || buildJustificationLetter(form, icdCode, nemoContext?.chart ?? null, requirements);
    const treatingPhysicianName = nemoContext?.chart?.attendingPhysician;
    const coverageSummary = buildCoverageAdvisorSummary(requirements);
    const detail = buildPaSubmissionDetail({
      id,
      ref: id,
      submittedAt,
      status: "Ready for physician sign-off",
      treatingPhysicianName,
      patientName: form.patientName,
      age: form.age,
      gender: form.gender,
      uhid: form.uhid,
      diagnosis: form.diagnosis,
      reasonForPa: form.reasonForPa,
      insurerName: form.insurerName,
      policyNumber: form.policyNumber,
      tpaName: form.tpaName,
      plannedProcedure: form.plannedProcedure,
      icd10: icdCode,
      attachmentUploads,
      justificationLetter: justification,
      patientCoverageSummary: coverageSummary,
    });
    savePaDetail(detail);

    const saved = localStorage.getItem("nemoCases");
    const existing = saved ? (JSON.parse(saved) as unknown[]) : [];
    const outboundCase: NemoCaseListRow = {
      id: detail.id,
      patient: detail.patient.name,
      diagnosis: detail.clinical.diagnosis,
      insurer: detail.insurerName,
      ref: detail.ref,
      submittedAt: detail.submittedAt,
      status: "Ready for physician sign-off",
      treatingPhysicianName,
    };
    localStorage.setItem("nemoCases", JSON.stringify([outboundCase, ...existing]));
    router.push("/dashboard");
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white/80 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm backdrop-blur-sm transition hover:border-violet-200 hover:bg-violet-50/50 hover:text-violet-900"
      >
        <span aria-hidden className="text-violet-600">
          ←
        </span>
        Back to dashboard
      </Link>

      <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 p-6 shadow-xl shadow-slate-200/50 ring-1 ring-violet-100/40 backdrop-blur-sm sm:p-8">
        <div
          className="pointer-events-none absolute -left-20 top-0 h-64 w-64 rounded-full bg-gradient-to-br from-violet-400/20 to-transparent blur-3xl"
          aria-hidden
        />
        <div className="pointer-events-none absolute -right-24 bottom-0 h-56 w-56 rounded-full bg-gradient-to-tl from-indigo-400/15 to-transparent blur-3xl" aria-hidden />
        <div className="relative">
          {!(phase === "running" && extractionFlowPhase === "review_eligibility") ? (
            <div className="flex flex-col gap-2 border-b border-slate-100 pb-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-violet-700/85">NeMo intake</p>
                <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
                  {phase === "form" ? "Create routed PA case" : "PA case"}
                </h1>
              </div>
            </div>
          ) : null}
          <div className="mt-5">
            {phase === "form" ? (
              <div className="space-y-6">
                <p className="text-sm text-slate-600">
                  Pick a patient from EHR, or type a hospital ID manually. NeMo fills PA details from the matched chart so the
                  forwarding desk can route physician-authored packets with patient coverage visibility.
                </p>
                <div className="rounded-lg border border-violet-200/70 bg-violet-50/60 px-3 py-2 text-xs text-violet-900">
                  Need to edit all clinical data in mock EHR and save it for dynamic extraction?{" "}
                  <Link href="/reference/mock-data" className="font-semibold underline underline-offset-2">
                    Open Mock Data Studio
                  </Link>
                  . Use &quot;Save permanently to disk&quot; there so your changes persist across runs.
                </div>
                <div className="rounded-xl border border-violet-200/80 bg-gradient-to-br from-violet-50/90 via-white to-indigo-50/30 p-5 shadow-sm shadow-violet-100/50">
                  <h3 className="text-sm font-semibold text-slate-900">Start PA case</h3>
                  <div className="mt-3 grid max-w-2xl gap-3 sm:grid-cols-2">
                    <label className="text-sm font-medium text-slate-700">
                      Select patient from EHR
                      <select
                        value={form.uhid}
                        onChange={(e) => choosePatientByUhid(e.target.value)}
                        className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-violet-300"
                      >
                        <option value="">Select patient</option>
                        {patientOptions.map((p) => (
                          <option key={p.uhid} value={p.uhid}>
                            {p.name} — {p.uhid}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="text-sm font-medium text-slate-700">
                      Or enter hospital ID manually
                      <input
                        value={form.uhid}
                        onChange={(e) => setForm((p) => ({ ...p, uhid: e.target.value }))}
                        placeholder="e.g. UHID-CH-8821"
                        className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 font-mono text-sm outline-none focus:ring-2 focus:ring-violet-300"
                      />
                    </label>
                  </div>
                  {runError ? <p className="mt-3 text-sm text-rose-600">{runError}</p> : null}
                  <button
                    type="button"
                    onClick={() => void runNemo()}
                    className="mt-4 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-violet-500/25 transition hover:from-violet-500 hover:to-indigo-500"
                  >
                    Activate Agent
                  </button>
                </div>
              </div>
        ) : null}

        {phase === "running" ? (
          <div className="mt-6 space-y-5">
            <div key={extractionFlowPhase} className="nemo-flow-panel space-y-5">
            {extractionFlowPhase === "idle" ? (
              <p className="text-sm text-slate-600 transition-opacity duration-500">Resolving hospital ID against the embedded mock EHR…</p>
            ) : null}

            {extractionFlowPhase === "preview_case" ? (
              <section className="rounded-xl border border-violet-300 bg-violet-50/70 p-5 shadow-sm transition-all duration-500">
                <h2 className="text-base font-semibold text-slate-900">
                  <ExtractionStreamHeading text="Case extracted from embedded EHR" labelClassName="font-semibold text-slate-900" />
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">
                  NeMo matched your hospital ID to the in-memory chart and merged demographics, clinical context, insurer, and
                  policy metadata into this prior-auth case. The fields below are exactly what will travel with the submission.
                </p>
                <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                  {EXTRACTED_FIELD_ORDER.map((k) => (
                    <div key={k} className="min-w-0 rounded-lg border border-violet-100 bg-white/90 px-3 py-2">
                      <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                        {k === "patientName" ? "Patient name" : k === "uhid" ? "Hospital ID" : FIELD_LABELS[k]}
                      </dt>
                      <dd className="mt-1 break-words text-sm font-medium text-slate-900">{String(form[k]).trim() || "—"}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}

            {extractionFlowPhase === "review_eligibility" && extractionPipeline.length > 0 ? (
              <section className="rounded-2xl border border-violet-300/50 bg-violet-100 p-4 shadow-lg shadow-violet-200/40 transition-all duration-500 sm:p-6">
                <div className="flex min-h-[58vh] items-center justify-center">
                  {extractionStepIndex >= 0 && extractionStepIndex < extractionPipeline.length ? (
                    <ReviewEligibilityStepCard
                      key={`${extractionStepIndex}-${extractionPipeline[extractionStepIndex]!.title}`}
                      step={extractionPipeline[extractionStepIndex]!}
                      status="current"
                      stepIndex={extractionStepIndex}
                      totalSteps={extractionPipeline.length}
                      onDetailToggle={handleExtractionDetailToggle}
                    />
                  ) : (
                    <p className="text-xs text-slate-500">Preparing first extraction turn…</p>
                  )}
                </div>
              </section>
            ) : null}

            {extractionFlowPhase === "cross_check" ? (
              <section className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-5 shadow-sm transition-all duration-500">
                <h2 className="text-base font-semibold text-slate-900">
                  <ExtractionStreamHeading text="Eligibility cross-check" labelClassName="font-semibold text-slate-900" />
                </h2>
                {crossCheckSummaryVisible ? (
                  <div className="nemo-flow-panel mt-3 rounded-lg border border-violet-200 bg-white/95 p-4 shadow-sm">
                    <p className="text-xs font-medium text-violet-900">
                      <ExtractionStreamHeading
                        text="Sum up"
                        labelClassName="font-medium text-violet-900"
                      />
                    </p>
                    <div className="mt-3 max-h-[min(70vh,560px)] overflow-y-auto text-sm leading-relaxed text-slate-800">
                      <div className="whitespace-pre-line">{crossCheckExtractionSummary}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => crossCheckContinueRef.current?.()}
                      className="mt-4 w-full rounded-lg bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-violet-800 sm:w-auto"
                    >
                      Continue to eligibility cross-checks
                    </button>
                  </div>
                ) : (
                  <>
                    {flowPaused ? (
                      <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50/90 px-3 py-2 text-xs font-medium text-amber-900">
                        Extraction paused while detail is open. Collapse detail/evidence to resume.
                      </div>
                    ) : null}
                    {requirements.length === 0 ? (
                      <p className="mt-3 text-sm text-slate-600">Preparing insurer threshold checks…</p>
                    ) : (
                      <ul className="mt-3 space-y-2">
                        {(() => {
                          const latest = requirements[requirements.length - 1];
                          if (!latest) return null;
                          return (
                            <EligibilityQuestionRow
                              key={latest.id}
                              requirement={latest}
                              onRemediateNo={remediateCrossCheck}
                              onDetailToggle={handleCrossCheckDetailToggle}
                            />
                          );
                        })()}
                      </ul>
                    )}
                  </>
                )}
              </section>
            ) : null}

            {extractionFlowPhase === "relevant_details" ? (
              <section className="rounded-xl border border-slate-200 bg-slate-50 p-5 shadow-sm transition-all duration-500">
                <h2 className="text-base font-semibold text-slate-900">
                  <ExtractionStreamHeading text="Relevant details from mock HIS" labelClassName="font-semibold text-slate-900" />
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">
                  Condensed narrative of what NeMo pulled from the hospital chart for this episode—useful context before you sign
                  off or attach more evidence.
                </p>
                <div className="mt-4 text-sm leading-relaxed text-slate-800">
                  {relevantDetailsProse.split("\n\n").map((para, pi) => (
                    <p key={pi} className={pi > 0 ? "mt-4" : undefined}>
                      {para}
                    </p>
                  ))}
                </div>
              </section>
            ) : null}

            {extractionFlowPhase === "extraction_finished" ? (
              <section className="rounded-xl border border-slate-300 bg-white p-5 shadow-sm transition-all duration-500">
                <h2 className="text-base font-semibold text-slate-900">
                  <ExtractionStreamHeading text="Extraction finished" labelClassName="font-semibold text-slate-900" />
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">
                  NeMo has finished the scripted extraction path. If any insurer checks returned <strong>no</strong>, resolve them
                  below before continuing to final review.
                </p>
                {crossCheckHasFailure ? (
                  <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50/90 p-4">
                    <p className="text-sm font-medium text-amber-950">Clear these items to proceed</p>
                    <p className="mt-1 text-xs leading-relaxed text-amber-900/90">
                      Upload the missing artefact on each row (prototype behaviour) so the answer flips to yes, then the run will
                      advance automatically.
                    </p>
                    <ul className="mt-3 space-y-2">
                      {requirements
                        .filter((r) => r.answer === "no")
                        .map((r) => (
                          <EligibilityQuestionRow
                            key={`redo-${r.id}`}
                            requirement={r}
                            onRemediateNo={remediateCrossCheck}
                            onDetailToggle={handleCrossCheckDetailToggle}
                          />
                        ))}
                    </ul>
                  </div>
                ) : (
                  <p className="mt-3 text-sm font-medium text-emerald-800">All cross-check gates returned yes — continuing…</p>
                )}
              </section>
            ) : null}
            </div>
          </div>
        ) : null}

        {phase === "ready" ? (
          <div
            className={`mt-5 rounded-xl border p-4 ${
              crossCheckHasFailure ? "border-amber-200 bg-amber-50/80" : "border-emerald-200 bg-emerald-50/70"
            }`}
          >
            <div className={`flex items-center gap-2 ${crossCheckHasFailure ? "text-amber-900" : "text-emerald-800"}`}>
              <Tick done={!crossCheckHasFailure} />
              <p className="text-sm font-medium">
                {crossCheckHasFailure
                  ? "Extraction finished — one or more cross-checks are no. Open each failed row for a full breakdown, attach the missing artefact there, and the check will clear to yes."
                  : "PA routing package complete — NeMo finished extraction and threshold validation."}
              </p>
            </div>
            {!crossCheckHasFailure && (
              <button onClick={finalizeCase} className="mt-3 rounded-md bg-emerald-700 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-800">
                Open physician + patient review
              </button>
            )}
          </div>
        ) : null}

        {phase === "review" ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
              <p className="font-medium text-slate-900">Human review — pre-authorisation packet</p>
              <p className="mt-1 text-xs text-slate-600">
                Layout follows fields commonly required on insurer prior-auth forms (patient particulars, policy, hospital, admission, clinical details, treatment, cost
                break-up, attachments, and clinical justification).
              </p>
            </div>
            <div className="rounded-lg border border-violet-200 bg-violet-50/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-violet-900">Attachment checklist — upload physical files</p>
                <p className="text-xs font-medium text-violet-800">{totalAttachedFiles} file(s) attached</p>
              </div>
              <p className="mt-1 text-xs text-violet-800/90">
                These files are attached to the PA package metadata and shown in Section 8 for physician review.
              </p>
              <div className="mt-3 space-y-3">
                {PA_ATTACHMENT_LABELS.map((label) => {
                  const files = attachmentUploads[label] ?? [];
                  return (
                    <div key={label} className="rounded-md border border-violet-200 bg-white p-3">
                      <p className="text-xs font-semibold text-slate-800">{label}</p>
                      <label className="mt-2 inline-flex cursor-pointer items-center rounded-md border border-violet-300 bg-violet-50 px-2.5 py-1.5 text-xs font-medium text-violet-900 hover:bg-violet-100">
                        Attach files
                        <input
                          type="file"
                          multiple
                          className="hidden"
                          onChange={(e) => {
                            addAttachmentFiles(label, e.target.files);
                            e.target.value = "";
                          }}
                        />
                      </label>
                      {files.length > 0 ? (
                        <ul className="mt-2 space-y-1 text-xs text-slate-700">
                          {files.map((f) => (
                            <li key={`${label}-${f.name}-${f.sizeBytes}`} className="flex items-center justify-between gap-3">
                              <span className="truncate">
                                {f.name} · {(f.sizeBytes / 1024).toFixed(1)} KB
                              </span>
                              <button
                                type="button"
                                onClick={() => removeAttachmentFile(label, f.name)}
                                className="shrink-0 rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                              >
                                Remove
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-2 text-xs text-amber-700">No file attached yet.</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
            <PaPackageView d={draftPaPackage} />
            <button
              type="button"
              onClick={writeJustificationLetter}
              className="rounded-md bg-violet-700 px-4 py-2 text-sm font-medium text-white hover:bg-violet-800"
            >
              Generate physician justification
            </button>
          </div>
        ) : null}

        {phase === "letter" ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-lg border border-violet-200 bg-violet-50/50 p-4">
              <h3 className="text-sm font-semibold text-violet-900">Section 9 — Physician clinical justification</h3>
              <p className="mt-1 text-xs text-slate-600">
                Wording is generated from diagnosis, chart evidence, and AI drafting. When you route this package, it goes to the
                treating physician on the chart for approval; after sign-off it can be forwarded to the insurer.
              </p>
              <pre className="mt-3 min-h-[120px] whitespace-pre-wrap rounded-md border border-violet-100 bg-white p-3 text-sm leading-relaxed text-slate-800">
                {letterPreview}
                {!letterTypedComplete && letterPreview.length > 0 ? (
                  <span className="inline-block h-4 w-0.5 animate-pulse bg-violet-500 align-middle" />
                ) : null}
              </pre>
              {letterTypedComplete ? (
                <button
                  type="button"
                  onClick={() => void sendToTreatingPhysician()}
                  className="mt-3 rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
                >
                  Route for physician sign-off
                </button>
              ) : null}
            </div>
          </div>
        ) : null}

        {phase === "submitting" ? (
          <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white/95 px-6 text-center">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-violet-200 border-t-violet-700" aria-hidden />
            <p className="mt-4 text-base font-medium text-slate-900">Routing to treating physician</p>
            <p className="mt-2 text-sm text-slate-600">Filing the PA packet for attending sign-off before insurer forwarding…</p>
          </div>
        ) : null}
        </div>
        </div>
      </div>
    </div>
  );
}
