"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { MockEhrDirectory } from "@/components/mock-ehr-directory";
import { PolicyDatabankPanel } from "@/components/policy-databank-panel";
import { PaPackageView } from "@/components/pa-package-view";
import { buildPaSubmissionDetail, savePaDetail } from "@/lib/pa-submission-storage";
import {
  compilingLinesFromBankEntry,
  getPolicyBank,
  policyReadingLinesFromBankEntry,
  selectBoundThresholdRows,
  type PolicyDatabankEntry,
} from "@/lib/insurance-engine/policy-databank";
import { analyzeHdfcMedicalNecessityNarrative } from "@/lib/insurance-engine/hdfc-medical-necessity-narrative";
import { buildExtractionFromChart } from "@/lib/nemo-extraction-from-chart";
import { formatProblemDxLine, getProblemList, problemListClinicalString } from "@/lib/mock-ehr/chart-problems";
import {
  chartInsurerToPrototype,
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
const PREVIEW_EXTRACTED_CASE_MS = 10_000;
const EXTRACTION_REVIEW_STEP_MS = 4000;
const RELEVANT_DETAILS_HOLD_MS = 4000;

const INSURER_RULES: Record<FormState["insurerName"], string[]> = {
  "Star Health": ["Specialist recommendation mandatory", "Recent diagnostics within 15 days", "Pre-existing wait period satisfied"],
  "HDFC Ergo": ["Procedure code must match policy schedule", "Medical necessity in treating note", "Room-rent eligibility compliance"],
};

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

/** Loose match: typed name vs MPI legal name (first token or substring). */
function nameLikelyMatchesChart(typed: string, chartLegalName: string): boolean {
  const a = normalizePersonName(typed);
  const b = normalizePersonName(chartLegalName);
  if (!a || !b) return false;
  if (a === b) return true;
  const [aFirst] = a.split(" ");
  const [bFirst] = b.split(" ");
  if (aFirst && bFirst && (a.startsWith(bFirst) || b.startsWith(aFirst))) return true;
  return b.includes(a) || a.includes(b);
}
function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

/** Clinical justification body varies by documented diagnosis (insurer PA attachment style). */
function buildJustificationLetter(form: FormState, icd10: string): string {
  const dx = form.diagnosis.toLowerCase();
  const proc = form.plannedProcedure;
  const patient = form.patientName;
  const ins = coerceInsurerName(form.insurerName);

  if (dx.includes("gall") || dx.includes("chole") || dx.includes("biliary")) {
    return `PRIOR AUTHORISATION — CLINICAL JUSTIFICATION\n\nPatient: ${patient}\nProvisional diagnosis: ${form.diagnosis} (ICD-10 ${icd10})\nProposed procedure: ${proc}\n\nThe patient has symptomatic cholelithiasis with recurrent biliary pain and supporting imaging. Conservative management has not provided durable relief. Laparoscopic cholecystectomy is indicated to treat the underlying pathology, reduce risk of complications (including cholecystitis, obstructive jaundice, and pancreatitis), and restore functional status.\n\nInvestigations on file support the diagnosis and fitness for elective short-stay surgery. The treating surgeon has documented indication and plan of care.\n\nWe request ${ins} to authorise the proposed procedure and associated hospitalisation in accordance with the member’s policy benefits and applicable sub-limits.\n\nAuthorised treating physician`;
  }
  if (dx.includes("cabg") || dx.includes("coronary") || dx.includes("ischemic") || dx.includes("cad")) {
    return `PRIOR AUTHORISATION — CLINICAL JUSTIFICATION\n\nPatient: ${patient}\nProvisional diagnosis: ${form.diagnosis} (ICD-10 ${icd10})\nProposed procedure: ${proc}\n\nThe patient has significant coronary artery disease corroborated by angiography, with symptoms and functional limitation. Despite guideline-directed medical therapy where appropriate, revascularisation by coronary artery bypass grafting is recommended by cardiology and cardiothoracic surgery to improve symptoms and long-term outcomes.\n\nRisk stratification, cardiac imaging, and multidisciplinary notes are included in the submission package.\n\nWe request ${ins} to grant pre-authorisation for the proposed cardiac surgery, intensive care as required, and in-patient stay under the entitled benefits.\n\nCardiology / CTVS team`;
  }
  if (dx.includes("append")) {
    return `PRIOR AUTHORISATION — CLINICAL JUSTIFICATION\n\nPatient: ${patient}\nProvisional diagnosis: ${form.diagnosis} (ICD-10 ${icd10})\nProposed procedure: ${proc}\n\nClinical presentation and investigations are consistent with acute appendicitis requiring surgical management. Delay increases the risk of perforation, peritonitis, and sepsis. Appendectomy is the standard of care.\n\nThe surgical team has documented urgency, findings, and operative plan.\n\nWe request ${ins} to authorise emergency / expedited surgical management and hospitalisation charges as per policy.\n\nSurgical team`;
  }
  return `PRIOR AUTHORISATION — CLINICAL JUSTIFICATION\n\nPatient: ${patient}\nProvisional diagnosis: ${form.diagnosis} (ICD-10 ${icd10})\nProposed procedure: ${proc}\n\n${form.reasonForPa}\n\nTreating records establish medical necessity: presenting illness, clinical findings, investigations, and specialist recommendation support the requested admission and intervention. The proposed treatment aligns with accepted practice for this condition.\n\nWe request ${ins} to approve pre-authorised / cashless treatment under the member schedule, including room category and procedure package where applicable.\n\nTreating physician`;
}

function chartDxLines(chart: EhrPatient | null): string[] {
  if (!chart) return [];
  return [...chart.diagnoses, ...getProblemList(chart).map((r) => r.description)];
}

/** Evidence pack when surgical clauses from the policy bank bound, but not the gallbladder-only pack. */
function surgicalGenericEvidencePack(plannedProcedure: string) {
  return {
    icdHint: "R69",
    extractedData: [
      {
        id: "e1",
        label: "Operative indication",
        value: "Documentation supports an inpatient surgical plan",
        source: "Consultant notes + CPOE",
      },
      { id: "e2", label: "Planned intervention", value: plannedProcedure || "Named procedure on PA", source: "Planned procedure field" },
      {
        id: "e3",
        label: "Pre-op workup",
        value: "Labs and imaging weighted against the clauses that actually bound from the insurer table",
        source: "HIS extraction pass",
      },
      {
        id: "e4",
        label: "Specialist ownership",
        value: "Treating specialty documented with dated notes",
        source: "Specialist notes",
      },
    ],
    qaSeed: [
      {
        question: "Does the chart line up with the surgical obligations the policy bank bound for this admission?",
        answer: "yes",
        source: "BIND list + structured chart parse",
      },
      {
        question: "Are dates on investigations and the admission record consistent with those obligations?",
        answer: "yes",
        source: "ADT + lab/radiology timestamps",
      },
      {
        question: "Is the operative plan clearly attributed to a named specialist team?",
        answer: "yes",
        source: "Consult headings / signatures",
      },
    ],
  };
}

/** Pick extraction template from the same policy-bank BIND set NeMo used for thresholds (not a separate rule tree). */
function getProcedureProfile(
  policyBank: PolicyDatabankEntry,
  diagnosis: string,
  procedure: string,
  chart: EhrPatient | null,
) {
  const chartDx = chartDxLines(chart);
  const bound = selectBoundThresholdRows(policyBank, diagnosis, procedure, chartDx);
  const refs = new Set(bound.map((r) => r.clauseRef));

  if (refs.has("SH-CV-ANG-90") || refs.has("SH-CV-FIT")) {
    return {
      icdHint: "I25.10",
      extractedData: [
        { id: "e1", label: "Angiography summary", value: "Triple vessel CAD with critical LAD lesion", source: "Cath lab report, 08 Apr 2026" },
        { id: "e2", label: "Cardiac symptoms", value: "Exertional angina, NYHA III", source: "Cardiology note, 09 Apr 2026" },
        { id: "e3", label: "Cardiac function", value: "LVEF 45%, no acute failure", source: "ECHO report, 09 Apr 2026" },
        { id: "e4", label: "Surgery recommendation", value: "CABG advised by cardiothoracic team", source: "CTVS consult, 10 Apr 2026" },
      ],
      qaSeed: [
        { question: "Is angiographic severity consistent with CABG indication?", answer: "yes", source: "Angiography meets surgical criteria" },
        { question: "Is cardiology and CTVS concurrence documented?", answer: "yes", source: "Joint consult notes present" },
        { question: "Is pre-op cardiac fitness and risk stratification attached?", answer: "yes", source: "Pre-anesthesia and cardio risk assessment" },
      ],
    };
  }
  if (refs.has("SH-CONS-4W")) {
    return {
      icdHint: "K80.20",
      extractedData: [
        { id: "e1", label: "Ultrasound finding", value: "Multiple gallstones with wall thickening", source: "Radiology report, 07 Apr 2026" },
        { id: "e2", label: "Pain pattern", value: "Recurrent biliary colic, post-prandial", source: "OPD notes, 03-10 Apr 2026" },
        { id: "e3", label: "Inflammatory markers", value: "Mildly elevated CRP; CBC available", source: "HIS lab panel, 09 Apr 2026" },
        { id: "e4", label: "Surgeon plan", value: "Laparoscopic cholecystectomy advised", source: "Consultant note, 10 Apr 2026" },
      ],
      qaSeed: [
        { question: "Is ultrasound evidence consistent with symptomatic gallstone disease?", answer: "yes", source: "Radiology report supports diagnosis" },
        { question: "Is recurrent biliary pain documented in treating notes?", answer: "yes", source: "Clinical note timeline in EHR" },
        { question: "Is laparoscopic cholecystectomy indicated and planned?", answer: "yes", source: "Treating surgeon recommendation" },
      ],
    };
  }
  const starSurgical = ["SH-SURG-SIGN", "SH-SURG-IMG-15", "SH-LAB-ADM-7"].some((id) => refs.has(id));
  if (starSurgical) {
    return surgicalGenericEvidencePack(procedure);
  }

  const ctx = `${diagnosis} ${procedure} ${chartDx.join(" ")}`.toLowerCase();
  if (
    !refs.has("SH-CV-ANG-90") &&
    !refs.has("SH-CONS-4W") &&
    !starSurgical &&
    (ctx.includes("constip") || ctx.includes("medical management") || ctx.includes("ward care"))
  ) {
    return {
      icdHint: "K59.00",
      extractedData: [
        { id: "e1", label: "Primary diagnosis", value: "Medical admission consistent with ward-level care", source: "Problem list + admission diagnosis" },
        { id: "e2", label: "Care plan", value: procedure || "Inpatient medical management", source: "Planned procedure / care intent field" },
        { id: "e3", label: "Bowel / supportive care", value: "Bowel regimen, fluids, and monitoring per treating team", source: "CPOE + nursing notes" },
        { id: "e4", label: "Medical officer", value: "Physician-led plan; no operative consent pathway required", source: "Consultant medicine note" },
      ],
      qaSeed: [
        { question: "Does the chart support inpatient medical management for this diagnosis (not an unlisted operation)?", answer: "yes", source: "Admission orders and diagnosis alignment" },
        { question: "Are monitoring, medications, and escalation steps documented for this ward stay?", answer: "yes", source: "Daily notes and orders" },
        { question: "Is medical necessity for continued stay explained without relying on a surgical checklist?", answer: "yes", source: "Reason-for-PA and physician rationale" },
      ],
    };
  }
  return {
    icdHint: "R69",
    extractedData: [
      { id: "e1", label: "Primary complaint", value: "Symptoms match requested procedure context", source: "Reason for PA text + OPD notes" },
      { id: "e2", label: "Procedure intent", value: procedure || "Procedure requested", source: "Planned procedure field" },
      { id: "e3", label: "Recent workup", value: "Recent lab/imaging reports found and parsed", source: "HIS/EHR document extraction" },
      { id: "e4", label: "Treating recommendation", value: "Medical necessity documented by specialist", source: "Consultant recommendation note" },
    ],
    qaSeed: [
      { question: "Is this procedure clinically justified for the documented diagnosis?", answer: "yes", source: "Clinical indication note available" },
      { question: "Are recent reports sufficient to support PA submission?", answer: "yes", source: "Labs/imaging in accepted recency window" },
      { question: "Is specialist recommendation and admission rationale present?", answer: "yes", source: "Consultant and admission notes parsed" },
    ],
  };
}

function randomYesNo(): "yes" | "no" {
  return Math.random() < 0.5 ? "yes" : "no";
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
      what: `Demo row r1 (random local engine). Question was: «${clip(q, 200)}». Policy string used in text: «${pol}». Patient: «${form.patientName}». This branch is not the same as t-policy-link unless you align seeds.`,
      why: `Local buildEligibilityQuestions uses randomYesNo() for several r-rows — failure may not reflect a real chart defect.`,
      how: `app/(app)/cases/new/page.tsx → buildEligibilityQuestions → hintForCrossCheck.`,
      toFix: `Re-run for a different random draw, or rely on /api/pa/eligibility (policy-bank clause ids such as SH-… / HDFC-…) for deterministic checks.`,
    };
  }
  if (row.id === "r2") {
    return {
      what: `Demo row r2. Planned procedure «${clip(proc, 120)}», diagnosis «${clip(dx, 120)}», insurer ${ins}. Question: «${clip(q, 200)}».`,
      why: `Randomised demo coverage check — treat explanation as UI sample unless wired to a real engine.`,
      how: `buildEligibilityQuestions local merge.`,
      toFix: `Use live API path or adjust demo seeds if you need consistent behaviour.`,
    };
  }
  if (row.id === "r3") {
    return {
      what: `Demo row r3. reasonForPa excerpt: «${clip(form.reasonForPa, 200)}». Question: «${clip(q, 200)}».`,
      why: `Random necessity alignment in demo stack.`,
      how: `buildEligibilityQuestions.`,
      toFix: `Re-run or switch to API-driven checks.`,
    };
  }
  if (row.id.startsWith("r") && row.id.length <= 3) {
    return {
      what: `Demo checklist row ${row.id}. Insurer ${ins}. Question: «${clip(q, 220)}».`,
      why: `Prototype filler question; may be random yes/no.`,
      how: `buildEligibilityQuestions mapped rule text to INSURER_RULES / procedure profile.`,
      toFix: `Re-run the wizard or connect only API-backed checks if you need reproducible outcomes.`,
    };
  }
  if (row.id === "r11") {
    return {
      what: `Demo row r11 (ID consistency). PA name «${form.patientName}», UHID «${form.uhid}», chart linked: ${chart ? "yes" : "no"}. Question: «${clip(q, 200)}».`,
      why: `Local demo identity bundle check.`,
      how: `buildEligibilityQuestions filler block.`,
      toFix: `Align identifiers or re-roll random demo.`,
    };
  }
  if (row.id === "r12") {
    return {
      what: `Demo row r12 (attachments). Diagnosis «${clip(dx, 100)}», procedure «${clip(proc, 100)}». Chart docs: ${chart?.documents?.length ?? 0}. Question: «${clip(q, 200)}».`,
      why: `Demo attachment completeness.`,
      how: `Local demo question generator.`,
      toFix: `Upload flow on failing t-* rows is authoritative in this prototype.`,
    };
  }
  if (row.id === "r13") {
    return {
      what: `Demo row r13 (exclusions). Dx «${clip(dx, 120)}» / proc «${clip(proc, 120)}». Question: «${clip(q, 200)}».`,
      why: `Random demo exclusion narrative.`,
      how: `buildEligibilityQuestions.`,
      toFix: `Re-run or use API checks.`,
    };
  }
  if (row.id === "r14") {
    return {
      what: `Demo row r14 (room / package). Insurer ${ins}. Question: «${clip(q, 200)}».`,
      why: `Random entitlement demo.`,
      how: `Local demo.`,
      toFix: `Re-run demo or ignore if using API-only path.`,
    };
  }
  if (row.id === "r15") {
    return {
      what: `Demo row r15 (final local gate). Question: «${clip(q, 200)}».`,
      why: `Aggregates random demo stack — not the same as t-final-gate unless API used.`,
      how: `buildEligibilityQuestions.`,
      toFix: `Clear other failing rows or switch to API-driven flow.`,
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

function buildEligibilityQuestions(form: FormState, chart: EhrPatient | null): Omit<Requirement, "stage">[] {
  const insurer = coerceInsurerName(form.insurerName);
  const bank = getPolicyBank(insurer);
  const profile = getProcedureProfile(bank, form.diagnosis, form.plannedProcedure, chart);
  const insurerRules = INSURER_RULES[insurer];
  const base: Omit<Requirement, "stage">[] = [
    {
      id: "r1",
      question: `Is policy ${form.policyNumber || "member policy"} active for ${form.patientName}?`,
      answer: "yes" as const,
      source: "",
    },
    {
      id: "r2",
      question: `Is ${form.plannedProcedure || "the planned procedure"} covered by ${insurer}?`,
      answer: randomYesNo(),
      source: "",
    },
    {
      id: "r3",
      question: `Is reason for PA aligned to medical necessity: "${form.reasonForPa.slice(0, 70)}${form.reasonForPa.length > 70 ? "..." : ""}"?`,
      answer: randomYesNo(),
      source: "",
    },
  ].map((row) => ({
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
  const ruleDerived = insurerRules.map((rule, idx) => {
    const answer = randomYesNo();
    return {
      id: `r${4 + idx}`,
      question: `Does case satisfy ${insurer} rule: ${rule}?`,
      answer,
      source: hintForCrossCheck(answer === "yes", `${insurer} rule: ${rule}`),
    };
  });
  const procedureDerived = profile.qaSeed.map((q, idx) => {
    const answer = randomYesNo();
    return {
      id: `r${4 + insurerRules.length + idx}`,
      question: q.question,
      answer,
      source: hintForCrossCheck(answer === "yes", q.source),
    };
  });

  const filler: Omit<Requirement, "stage">[] = [
    {
      id: "r11",
      question: "Are patient identifiers consistent across HIS and insurer records?",
      answer: randomYesNo(),
      source: "",
    },
    {
      id: "r12",
      question: "Are required labs and key reports attached for reviewer audit?",
      answer: randomYesNo(),
      source: "",
    },
    {
      id: "r13",
      question: "Are exclusions flags clear for this diagnosis-procedure pairing?",
      answer: randomYesNo(),
      source: "",
    },
    {
      id: "r14",
      question: "Is requested admission type aligned with policy entitlement?",
      answer: randomYesNo(),
      source: "",
    },
    {
      id: "r15",
      question: "Can this case proceed to final PA submission?",
      answer: randomYesNo(),
      source: "",
    },
  ].map((row) => ({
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
      `The TPA route on the form reads ${form.tpaName || "—"}. In this prototype the eligibility ping is always treated as “active” so later steps have a stable payer context.`,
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
    return [
      `NeMo opened only ${bank.shortTitle} (${bank.rulesetId}) for ${ins}; it does not pull another insurer’s pack in the same run.`,
      `Because your case is framed as ${dx} with ${proc}, it re-ranked the booklet excerpts so the sections that mention similar problems float to the top.`,
      `Headings NeMo actually read, in that order: ${headings.join(" → ")}.`,
      `Those excerpts are what later rules translate into “must show” checkpoints for ${ins}.${concern}`,
    ].join("\n\n");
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
      `NeMo read the live mock chart for ${chart.name} (${chart.age}y, ${chart.sex}), admitted ${chart.admissionDate} on ${chart.ward} under ${chart.attendingPhysician}.`,
      `Problems documented on the chart (ICD-10-CM style) are: ${problemListClinicalString(chart)}. Your PA is anchored on ${dx} with ${proc}—NeMo used that pairing to decide which chart artefacts matter for this insurer pass.`,
      chart.documents.length
        ? `It pulled ${chart.documents.length} documents from the episode; the first ones it weighted for this diagnosis path are:\n${docLines.join("\n")}`
        : "The chart fixture has no admission documents to list.",
      chart.labs.length
        ? `Laboratory data (${chart.labs.length} panels on file) includes:\n${labLines.join("\n")}`
        : "",
      chart.specialistNotes.length
        ? `Consultant notes NeMo carried forward:\n${noteLines.join("\n")}`
        : "",
      extractedBullets.length
        ? `It also flattened a short insurer-facing fact list for replay:\n${extractedBullets.join("\n")}`
        : "",
    ]
      .filter(Boolean)
      .join("\n\n");
  }

  if (title === "Compiling insurer thresholds") {
    const binds = detailLines.filter((l) => l.startsWith("BIND "));
    const encounterLine = detailLines.find((l) => l.startsWith("Encounter:")) ?? "";
    const scopeLine = detailLines.find((l) => l.startsWith("Threshold compile scoped")) ?? "";
    const compileSummary =
      detailLines.find((l) => l.startsWith("Compiling:")) ??
      detailLines.find((l) => l.includes(" of ") && l.includes(" rows from ")) ??
      "";
    const chartFacts = detailLines.find((l) => l.startsWith("Chart facts:")) ?? "";
    const bindHuman = binds.map((l) => {
      const m = l.match(/^BIND\s+(\S+)\s+—\s*(.+)$/);
      return m ? `• ${m[1]} — ${m[2].trim()}` : `• ${l.trim()}`;
    });
    return [
      encounterLine || `NeMo tied the encounter to ${form.patientName}, ${form.uhid}, and ${ins}.`,
      scopeLine || `It limited the rule table to ${ins} only.`,
      compileSummary || `It counted how many databank rows apply to ${dx} with ${proc}.`,
      chartFacts || (chart
        ? `Chart weighting used ${chart.documents.length} documents and ${chart.labs.length} labs from the admission above.`
        : "No chart was available, so only PA-side text fed the bind."),
      binds.length
        ? `For the upcoming checklist it materialised ${binds.length} concrete obligations, including:\n${bindHuman.join("\n")}`
        : "No BIND rows were produced—double-check diagnosis and procedure wording if you expected a longer list.",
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
  compilingLines: string[],
  chart: EhrPatient | null,
): Omit<AgentActivity, "id" | "stage">[] {
  const insurer = form.insurerName;
  const profile = getProcedureProfile(policyBank, form.diagnosis, form.plannedProcedure, chart);
  const { extractedData } = buildExtractionFromChart(chart, form, profile);
  const extractedLines = extractedData.map((e) => `Extracted · ${e.label}: ${e.value} ← ${e.source}`);
  return [
    {
      title: "Policy active",
      summary: `Validating member and policy activation for ${insurer}.`,
      details: [
        `Insurer channel: ${insurer} (rules engine profile loaded)`,
        `Policy number matched: ${form.policyNumber || "member policy on file"}`,
        `Member mapped to UHID ${form.uhid || "available in HIS"}`,
        `TPA route: ${form.tpaName} — eligibility ping returned active`,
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
          ? `Coded problem list on chart: ${problemListClinicalString(chart)} — evidence pack chosen from the same policy-bank BIND set as thresholds`
          : `Diagnosis on form: "${form.diagnosis}" — evidence pack chosen from BIND rows for this insurer + text`,
        "Structured facts extracted from connected records:",
        ...extractedLines,
        `Reason-for-PA snippet used: "${form.reasonForPa.slice(0, 90)}${form.reasonForPa.length > 90 ? "..." : ""}"`,
      ],
    },
    {
      title: "Compiling insurer thresholds",
      summary: `Binding ${insurer} databank rules to this patient, diagnosis, and procedure (chart facts included when present).`,
      details: compilingLines,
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

function LoadingDots({ className = "bg-violet-600" }: { className?: string }) {
  return (
    <span className="ml-1 inline-flex gap-0.5 align-middle" aria-hidden>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className={`inline-block h-1.5 w-1.5 rounded-full ${className} opacity-70 animate-pulse`}
          style={{ animationDelay: `${i * 200}ms` }}
        />
      ))}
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

/** Single readable recap before cross-check: same human stories as the eligibility cards, in order. */
function buildNemoExtractionSummary(pipeline: PipelineStep[], form: FormState, chart: EhrPatient | null): string {
  const ins = form.insurerName;
  const intro = [
    "What NeMo extracted",
    "",
    `This is one continuous read-through of every extraction pass NeMo finished for ${form.patientName} (${form.uhid}) with ${ins}.`,
    "Each section is rebuilt from the mock chart and PA fields you loaded for this session—pick a different patient or seed and the details change with that data.",
    "This recap is not an insurer decision; it only restates what was read before the yes/no checklist.",
    "",
    "Chart and policy content for this run were loaded from GET /api/nemo/run-context (server-side mock stores, including mock data studio overrides).",
    "",
  ].join("\n");

  const body = pipeline
    .map((s, i) => {
      return [`Step ${i + 1} — ${s.title}`, "", s.humanNarrative].join("\n");
    })
    .join("\n\n---\n\n");

  return `${intro}\n${body}`;
}

type NemoRunContextPayload = {
  chart: EhrPatient | null;
  policyBank: PolicyDatabankEntry;
  insurerUsed: PrototypeInsurer;
  patients: EhrPatient[];
};

async function fetchNemoRunContext(uhid: string, insurer: PrototypeInsurer): Promise<NemoRunContextPayload | null> {
  const params = new URLSearchParams();
  if (uhid.trim()) params.set("uhid", uhid.trim());
  params.set("insurer", insurer);
  const res = await fetch(`/api/nemo/run-context?${params}`, { credentials: "include" });
  if (!res.ok) return null;
  return (await res.json()) as NemoRunContextPayload;
}

function traceLineToReadable(line: string): string {
  const t = line.trim();
  if (!t) return "";
  return linesToProseParagraphs([t]);
}

function ReviewEligibilityStepCard({ step, status }: { step: PipelineStep; status: "done" | "current" }) {
  const [showDetail, setShowDetail] = useState(false);

  const fullExplanationPanel = (
    <div className="nemo-flow-panel mt-2 rounded-lg border border-violet-200/80 bg-white p-3 shadow-sm">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Full extraction narrative</p>
        <div className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-800">{step.humanNarrative}</div>
      </div>
      <div className="mt-4 border-t border-slate-200 pt-3">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Complete source-level trace</p>
        <p className="mt-1 text-[11px] leading-snug text-slate-500">
          Every line NeMo used while running this step — shown in full below.
        </p>
        <div className="mt-2 space-y-2.5">
          {step.detailLines.map((line, i) => (
            <p
              key={i}
              className="border-l-2 border-violet-300 pl-2.5 text-sm leading-relaxed text-slate-800"
            >
              {traceLineToReadable(line)}
            </p>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div
      className={`rounded-lg border px-2.5 py-2 transition-all duration-500 ease-out ${
        status === "current" ? "border-violet-400 bg-violet-50/90 shadow-sm shadow-violet-100/60" : "border-slate-200 bg-slate-50/90"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <h3 className="text-xs font-semibold leading-tight text-violet-900">{step.title}</h3>
        {status === "done" ? (
          <span className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
            Done
          </span>
        ) : (
          <span className="flex shrink-0 items-center text-[10px] font-semibold uppercase tracking-wide text-violet-800">
            Running
            <LoadingDots />
          </span>
        )}
      </div>
      <p className="mt-1 text-[11px] leading-snug text-slate-600">{step.summary}</p>

      {!showDetail ? (
        <button
          type="button"
          onClick={() => setShowDetail(true)}
          className="mt-1.5 text-[11px] font-medium text-violet-700 underline decoration-violet-300 underline-offset-2 hover:text-violet-900"
        >
          View extraction detail
        </button>
      ) : (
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
      )}
    </div>
  );
}

function failureGuideFullText(guide: NoFailureGuide, rowSource: string): string {
  const head = rowSource.trim()
    ? `CHECK OUTPUT (exact text shipped with this row from the engine)\n${rowSource.trim()}\n\n---\n\n`
    : "";
  return `${head}${[guide.what, guide.why, guide.how, guide.toFix].join("\n\n")}`;
}

function EligibilityQuestionRow({
  requirement: r,
  onRemediateNo,
}: {
  requirement: Requirement;
  onRemediateNo: (id: string) => void;
}) {
  const [typedQ, setTypedQ] = useState("");
  const [noDetailOpen, setNoDetailOpen] = useState(false);
  const [yesDetailOpen, setYesDetailOpen] = useState(false);
  const runIdRef = useRef(0);

  useEffect(() => {
    runIdRef.current += 1;
    const runId = runIdRef.current;

    if (r.stage === "entering") {
      setTypedQ("");
      return;
    }

    if (r.stage === "loading" || r.stage === "answered") {
      setTypedQ(r.question);
      return;
    }

    if (r.stage === "question") {
      let cancelled = false;
      async function typeQ() {
        setTypedQ("");
        for (let i = 0; i <= r.question.length; i++) {
          if (cancelled || runIdRef.current !== runId) return;
          setTypedQ(r.question.slice(0, i));
          await sleep(10);
        }
      }
      void typeQ();
      return () => {
        cancelled = true;
      };
    }
  }, [r.id, r.stage, r.question]);

  useEffect(() => {
    if (r.answer === "yes") setNoDetailOpen(false);
    if (r.answer === "no") setYesDetailOpen(false);
  }, [r.answer]);

  useEffect(() => {
    setYesDetailOpen(false);
    setNoDetailOpen(false);
  }, [r.id]);

  const isNo = r.stage === "answered" && r.answer === "no";
  const isYes = r.stage === "answered" && r.answer === "yes";
  const guide = r.failureGuide;

  return (
    <li
      className={`rounded-lg border border-violet-200 bg-white px-3 py-2 text-sm transition-all duration-300 ${
        r.stage === "entering" ? "translate-y-2 opacity-0" : "translate-y-0 opacity-100"
      } ${isNo ? "border-rose-200/80" : ""}`}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-violet-800">
          {typedQ}
          {r.stage === "question" && typedQ.length < r.question.length ? (
            <span className="inline-block h-3 w-0.5 animate-pulse bg-violet-500 align-middle" />
          ) : null}
        </p>
        {r.stage === "answered" ? (
          isNo ? (
            <div className="flex shrink-0 flex-col items-end gap-1.5">
              <span className="rounded-md border border-rose-200 bg-rose-100 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-rose-800">
                no
              </span>
              <button
                type="button"
                onClick={() => setNoDetailOpen(true)}
                className="rounded-md border border-rose-300 bg-white px-2 py-1 text-xs font-medium text-rose-900 shadow-sm hover:bg-rose-50"
              >
                See why
              </button>
            </div>
          ) : (
            <div className="flex shrink-0 flex-col items-end gap-1.5">
              <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-emerald-900">
                yes
              </span>
              <button
                type="button"
                onClick={() => setYesDetailOpen(true)}
                className="rounded-md border border-emerald-300 bg-white px-2 py-1 text-xs font-medium text-emerald-950 shadow-sm hover:bg-emerald-50"
              >
                See evidence
              </button>
            </div>
          )
        ) : (
          <span
            className={`rounded-md px-2 py-0.5 text-xs font-semibold uppercase tracking-wide ${
              r.stage === "loading" ? "animate-pulse bg-violet-100 text-violet-700" : "bg-violet-100 text-violet-700"
            }`}
          >
            {r.stage === "loading" ? (
              <>
                cross-checking
                <LoadingDots />
              </>
            ) : (
              "question"
            )}
          </span>
        )}
      </div>
      <p className={`mt-1 text-xs ${isNo ? "text-rose-700/90" : "text-violet-700/80"}`}>
        {r.stage === "answered" ? (
          <>
            {isNo ? (
              <span>Hint: {r.source}</span>
            ) : (
              `Hint: ${r.source}`
            )}
          </>
        ) : (
          "Agent is comparing parsed data against insurer thresholds..."
        )}
      </p>
      {isYes && yesDetailOpen ? (
        <div className="mt-2 rounded-md border border-emerald-200 bg-emerald-50/80 p-3 text-sm text-slate-800">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-900">What was collected and how</p>
            <button
              type="button"
              onClick={() => setYesDetailOpen(false)}
              className="shrink-0 text-xs font-medium text-emerald-950 underline decoration-emerald-300 underline-offset-2 hover:text-emerald-950"
            >
              Hide
            </button>
          </div>
          {r.yesEvidence ? (
            <div className="mt-2 whitespace-pre-line leading-relaxed text-slate-800">{yesEvidenceFullText(r.yesEvidence)}</div>
          ) : (
            <div className="mt-2 whitespace-pre-line leading-relaxed text-slate-800">
              {`What data was collected\n\n${r.source || "Outcome yes — no extended trace on this demo row."}\n\nHow NeMo checked\n\nThreshold id ${r.id} replayed against PA + chart payload from the last eligibility response.\n\nWhere this data resides\n\nMock EHR JSON for this UHID and PA fields in this browser session; rules evaluated in-process on the server route.`}
            </div>
          )}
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
          ) : (
            <p className="mt-2 text-slate-700">
              See the hint above. Upload the missing artefact below to clear this check.
            </p>
          )}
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
    </li>
  );
}

export default function NewCasePage() {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(DEFAULT_FORM);
  const [phase, setPhase] = useState<"form" | "running" | "ready" | "review" | "letter" | "submitting">("form");
  const [requirements, setRequirements] = useState<Requirement[]>([]);
  const [crossCheckHasFailure, setCrossCheckHasFailure] = useState(false);
  const [icdCode, setIcdCode] = useState("K80.20");
  const [letterPreview, setLetterPreview] = useState("");
  const [letterTypedComplete, setLetterTypedComplete] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const crossCheckContinueRef = useRef<(() => void) | null>(null);

  const [nemoContext, setNemoContext] = useState<NemoRunContextPayload | null>(null);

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
            ? "Ready for insurer submission"
            : phase === "letter"
              ? "Generating justification letter"
              : "Human review — PA packet",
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
        justificationLetter:
          letterPreview.trim().length > 0
            ? letterPreview
            : "Not generated yet. Use “Write justification letter” to produce Section 9 (clinical justification) for the insurer / TPA packet.",
      }),
    [form, icdCode, letterPreview, phase, letterTypedComplete],
  );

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
    if (!form.patientName.trim() || !form.uhid.trim()) {
      setRunError("Enter the patient’s name and hospital ID (UHID or MRN), then continue.");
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
        setIcdCode(
          getProcedureProfile(policyBank, formForRun.diagnosis, formForRun.plannedProcedure, chart).icdHint,
        );
      }

      if (lookup && !chart) {
        setRunError("No chart matches that hospital ID. Choose a patient from the embedded EHR list or correct the ID.");
        setPhase("form");
        return;
      }

      await sleep(500);

      setExtractionFlowPhase("preview_case");
      await sleep(PREVIEW_EXTRACTED_CASE_MS);

      const chartRow = chart;
      const policyRoll = rollPolicyReadingRoll(formForRun, policyBank);
      const facts = chartRow
        ? {
            docCount: chartRow.documents.length,
            labCount: chartRow.labs.length,
            admissionDate: chartRow.admissionDate,
            patientName: chartRow.name,
            age: chartRow.age,
            uhid: chartRow.uhid,
            chartDiagnoses: getProblemList(chartRow).map((r) => formatProblemDxLine(r)),
          }
        : { docCount: 0, labCount: 0, admissionDate: "—" };
      const compilingLines = compilingLinesFromBankEntry(
        policyBank,
        formForRun.insurerName,
        formForRun.diagnosis,
        formForRun.plannedProcedure,
        facts,
      );
      const stepActivity = buildExtractionActivities(formForRun, policyBank, policyRoll, compilingLines, chartRow);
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

      const profile = getProcedureProfile(policyBank, formForRun.diagnosis, formForRun.plannedProcedure, chartRow);
      const { parsingLines } = buildExtractionFromChart(chartRow, formForRun, profile);
      setRelevantDetailsProse(
        buildRelevantDetailsProse(chartRow, formForRun, parsingLines, formForRun.insurerName),
      );

      setExtractionFlowPhase("review_eligibility");
      for (let i = 0; i < pipeline.length; i++) {
        setExtractionStepIndex(i);
        await sleep(EXTRACTION_REVIEW_STEP_MS);
      }

      setCrossCheckExtractionSummary(buildNemoExtractionSummary(pipeline, formForRun, chartRow));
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
        setRequirements((prev) => [...prev, { ...item, stage: "entering" }]);
        await sleep(520);
        setRequirements((prev) => prev.map((r) => (r.id === item.id ? { ...r, stage: "question" } : r)));
        await sleep(2600);
        setRequirements((prev) => prev.map((r) => (r.id === item.id ? { ...r, stage: "loading" } : r)));
        await sleep(2400);
        setRequirements((prev) => prev.map((r) => (r.id === item.id ? { ...r, stage: "answered" } : r)));
        await sleep(3800);
      }

      await sleep(1000);
      setExtractionFlowPhase("relevant_details");
      await sleep(RELEVANT_DETAILS_HOLD_MS);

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
        : getProcedureProfile(getPolicyBank(coerceInsurerName(form.insurerName)), form.diagnosis, form.plannedProcedure, null)
            .icdHint,
    );
    setPhase("review");
  }

  async function writeJustificationLetter() {
    setPhase("letter");
    setLetterTypedComplete(false);
    setLetterPreview("");
    const full = buildJustificationLetter(form, icdCode);
    for (let i = 1; i <= full.length; i++) {
      setLetterPreview(full.slice(0, i));
      await sleep(10);
    }
    setLetterTypedComplete(true);
  }

  async function submitToInsurer() {
    setPhase("submitting");
    await sleep(3000);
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
    const justification = letterPreview.trim() || buildJustificationLetter(form, icdCode);
    const detail = buildPaSubmissionDetail({
      id,
      ref: id,
      submittedAt,
      status: "Sent to insurer",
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
      justificationLetter: justification,
    });
    savePaDetail(detail);

    const saved = localStorage.getItem("nemoCases");
    const existing = saved ? (JSON.parse(saved) as unknown[]) : [];
    const outboundCase = {
      id: detail.id,
      patient: detail.patient.name,
      diagnosis: detail.clinical.diagnosis,
      insurer: detail.insurerName,
      ref: detail.ref,
      submittedAt: detail.submittedAt,
      status: "Sent to insurer" as const,
    };
    localStorage.setItem("nemoCases", JSON.stringify([outboundCase, ...existing]));
    router.push("/dashboard");
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Link href="/dashboard" className="text-sm font-medium text-slate-600 hover:text-slate-900">
        ← Back to dashboard
      </Link>

      <div className="rounded-2xl border border-violet-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-semibold text-slate-900">
          {phase === "form" ? "Create New PA Case" : `PA Case — ${form.patientName}`}
        </h1>

        {phase === "form" ? (
          <div className="mt-5 space-y-6">
            <p className="text-sm text-slate-600">
              Enter the <strong className="text-slate-900">patient name</strong> and{" "}
              <strong className="text-slate-900">hospital ID</strong> only. NeMo loads the mock EHR and the active insurer policy
              bank from the server (<code className="rounded bg-slate-100 px-1 text-xs">GET /api/nemo/run-context</code>) whenever
              you change ID or insurer, and again when you run the agent. On Continue, a matching chart fills gender, diagnosis,
              reason for PA, insurer, policy number, TPA, and planned procedure automatically; eligibility rules use{" "}
              <code className="rounded bg-slate-100 px-1 text-xs">POST /api/pa/eligibility</code> on the same chart snapshot.
            </p>

            <div className="grid gap-4 lg:grid-cols-2">
              <div className="min-w-0 space-y-2">
                <h2 className="text-sm font-semibold text-slate-900">Simulated hospital EHR</h2>
                <p className="text-xs text-slate-500">
                  Enterprise-style chart viewer (tabs, results table, signed notes). Patient list is loaded from the server with
                  mock studio overrides applied. Click a patient to copy name and UHID into “Start PA case”, or type them yourself.
                </p>
                {!nemoContext ? (
                  <p className="text-xs text-amber-800">Loading chart index from server…</p>
                ) : null}
                <MockEhrDirectory
                  patients={nemoContext?.patients ?? []}
                  selectedUhid={form.uhid}
                  onSelect={(p) =>
                    setForm((prev) => ({
                      ...prev,
                      patientName: p.name,
                      uhid: p.uhid,
                      insurerName: chartInsurerToPrototype(p.insurerOnFile),
                    }))
                  }
                />
              </div>
              <div className="min-w-0 space-y-2">
                <h2 className="text-sm font-semibold text-slate-900">Embedded insurer policy databank</h2>
                <p className="text-xs text-slate-500">
                  Only the active insurer for this patient is shown (from chart / PA). Pick a patient to switch Star Health vs HDFC
                  Ergo content.
                </p>
                <PolicyDatabankPanel
                  highlightInsurer={form.insurerName}
                  layout="patient"
                  activePolicyBank={nemoContext?.policyBank}
                />
              </div>
            </div>

            <div className="rounded-xl border border-violet-200 bg-violet-50/40 p-4">
              <h3 className="text-sm font-semibold text-slate-900">Start PA case</h3>
              <p className="mt-1 text-xs text-slate-600">Only these two fields are required before extraction.</p>
              <div className="mt-3 grid max-w-xl gap-3 sm:grid-cols-2">
                <label className="text-sm font-medium text-slate-700">
                  Patient name
                  <input
                    value={form.patientName}
                    onChange={(e) => setForm((p) => ({ ...p, patientName: e.target.value }))}
                    placeholder="e.g. Ritika Sharma"
                    autoComplete="name"
                    className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-violet-300"
                  />
                </label>
                <label className="text-sm font-medium text-slate-700">
                  Hospital ID (UHID or MRN)
                  <input
                    value={form.uhid}
                    onChange={(e) => setForm((p) => ({ ...p, uhid: e.target.value }))}
                    placeholder="e.g. UHID-CH-8821"
                    className="mt-1 w-full font-mono text-sm rounded-md border border-slate-200 bg-white px-3 py-2 outline-none focus:ring-2 focus:ring-violet-300"
                  />
                </label>
              </div>
              {runError ? <p className="mt-3 text-sm text-rose-600">{runError}</p> : null}
              <button
                type="button"
                onClick={() => void runNemo()}
                className="mt-4 rounded-md bg-violet-700 px-4 py-2 text-sm font-medium text-white hover:bg-violet-800"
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
                <h2 className="text-base font-semibold text-slate-900">Case extracted from embedded EHR</h2>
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
              <section className="rounded-lg border border-violet-200 bg-white p-3 shadow-sm transition-all duration-500 sm:p-4">
                <h2 className="text-sm font-semibold text-slate-900">Reviewing patient eligibility</h2>
                <p className="mt-1.5 text-xs leading-snug text-slate-600">
                  NeMo walks policy activation, insurer documentation, mock HIS extraction, and threshold compilation in order.
                  Use <strong className="font-medium text-slate-800">View extraction detail</strong> on any step to open the full
                  narrative and source-level trace.
                </p>
                <div className="mt-3 space-y-2">
                  {extractionPipeline.map((step, i) => {
                    const done = i < extractionStepIndex;
                    const current = i === extractionStepIndex;
                    if (!done && !current) return null;
                    return (
                      <ReviewEligibilityStepCard key={step.title} step={step} status={current ? "current" : "done"} />
                    );
                  })}
                </div>
              </section>
            ) : null}

            {extractionFlowPhase === "cross_check" ? (
              <section className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-5 shadow-sm transition-all duration-500">
                <h2 className="text-base font-semibold text-slate-900">Eligibility cross-check</h2>
                {crossCheckSummaryVisible ? (
                  <div className="nemo-flow-panel mt-3 rounded-lg border border-violet-200 bg-white/95 p-4 shadow-sm">
                    <p className="text-xs font-medium text-violet-900">
                      What NeMo extracted — recap for <strong className="font-semibold">{form.patientName}</strong> under{" "}
                      <strong className="font-semibold">{form.insurerName}</strong>.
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
                    <p className="mt-2 text-sm leading-relaxed text-slate-700">
                      Each item compares NeMo&apos;s parsed case to <strong className="font-medium text-slate-900">{form.insurerName}</strong> rules and your embedded chart.
                    </p>
                    {requirements.length === 0 ? (
                      <p className="mt-3 text-sm text-slate-600">Preparing insurer threshold questions…</p>
                    ) : (
                      <ul className="mt-3 space-y-2">
                        {requirements.map((r) => (
                          <EligibilityQuestionRow key={r.id} requirement={r} onRemediateNo={remediateCrossCheck} />
                        ))}
                      </ul>
                    )}
                  </>
                )}
              </section>
            ) : null}

            {extractionFlowPhase === "relevant_details" ? (
              <section className="rounded-xl border border-slate-200 bg-slate-50 p-5 shadow-sm transition-all duration-500">
                <h2 className="text-base font-semibold text-slate-900">Relevant details from mock HIS</h2>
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
                <h2 className="text-base font-semibold text-slate-900">Extraction finished</h2>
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
                          <EligibilityQuestionRow key={`redo-${r.id}`} requirement={r} onRemediateNo={remediateCrossCheck} />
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
                  : "PA case complete — NeMo has finished extraction and threshold validation."}
              </p>
            </div>
            {!crossCheckHasFailure && (
              <button onClick={finalizeCase} className="mt-3 rounded-md bg-emerald-700 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-800">
                Generate Final Human Review
              </button>
            )}
          </div>
        ) : null}

        {phase === "review" ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
              <p className="font-medium text-slate-900">Human review — pre-authorisation packet</p>
              <p className="mt-1 text-xs text-slate-600">
                Layout follows fields commonly required on insurer / TPA cashless PA forms (patient particulars, policy, hospital, admission, clinical details, treatment, cost
                break-up, attachments, and clinical justification).
              </p>
            </div>
            <PaPackageView d={draftPaPackage} />
            <button
              type="button"
              onClick={writeJustificationLetter}
              className="rounded-md bg-violet-700 px-4 py-2 text-sm font-medium text-white hover:bg-violet-800"
            >
              Write justification letter
            </button>
          </div>
        ) : null}

        {phase === "letter" ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-lg border border-violet-200 bg-violet-50/50 p-4">
              <h3 className="text-sm font-semibold text-violet-900">Section 9 — Clinical justification (diagnosis-specific)</h3>
              <p className="mt-1 text-xs text-slate-600">
                Wording is generated from the diagnosis and procedure entered on the case. Edit the case and re-run if you need a different letter.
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
                  onClick={submitToInsurer}
                  className="mt-3 rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
                >
                  Submit to insurer
                </button>
              ) : null}
            </div>
          </div>
        ) : null}

        {phase === "submitting" ? (
          <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white/95 px-6 text-center">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-violet-200 border-t-violet-700" aria-hidden />
            <p className="mt-4 text-base font-medium text-slate-900">Submitting to insurer</p>
            <p className="mt-2 text-sm text-slate-600">Transmitting your prior authorisation package…</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
