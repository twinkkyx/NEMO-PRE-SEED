export type TpaName = "Medi Assist" | "Paramount" | "Vipul Medcorp" | "Star Health" | "CGHS";

export interface SimulatedPatient {
  name: string;
  age: number;
  gender: "Female" | "Male" | "Other";
  diagnosisCode: string;
  diagnosisLabel: string;
  requestedTreatment: string;
  insurerName: TpaName;
  policyNumber: string;
  treatingPhysician: string;
}

export interface SimulatedRiskFlag {
  id: string;
  severity: "medium" | "high";
  title: string;
  description: string;
  impact: string;
  suggestedAddition?: string;
  actionRequired?: string;
}

export interface DashboardActionItem {
  id: string;
  patientName: string;
  age: number;
  requestedItem: string;
  insurer: TpaName;
  riskSummary: string;
  timeSensitivity: string;
}

export interface InProgressCase {
  id: string;
  patientName: string;
  requestedItem: string;
  insurer: TpaName;
  submittedOn: string;
  estimatedDecision: string;
  status: "Submitted" | "Under Review" | "Query Raised";
}

export interface RecentOutcome {
  id: string;
  patientName: string;
  requestedItem: string;
  decision: "Approved" | "Rejected";
  turnaroundTime?: string;
  denialPreview?: string;
}

export const SIMULATED_PATIENT: SimulatedPatient = {
  name: "Aarohi Sen",
  age: 34,
  gender: "Female",
  diagnosisCode: "G35",
  diagnosisLabel: "Multiple Sclerosis",
  requestedTreatment: "Natalizumab 300mg IV infusion",
  insurerName: "Medi Assist",
  policyNumber: "MA-4432-11-98",
  treatingPhysician: "Dr. Meera Nair, DM Neurology",
};

export const SIMULATED_DASHBOARD_ACTION_REQUIRED: DashboardActionItem[] = [
  {
    id: "PA-4471",
    patientName: "Aarohi Sen",
    age: 34,
    requestedItem: "Natalizumab - Cycle 3",
    insurer: "Medi Assist",
    riskSummary: "2 flags - review required",
    timeSensitivity: "Treatment due in 3 days",
  },
  {
    id: "PA-4463",
    patientName: "Rehan Varma",
    age: 41,
    requestedItem: "Botox for chronic migraine",
    insurer: "Star Health",
    riskSummary: "1 flag - coding mismatch risk",
    timeSensitivity: "Treatment due in 5 days",
  },
];

export const SIMULATED_DASHBOARD_IN_PROGRESS: InProgressCase[] = [
  {
    id: "PA-4459",
    patientName: "Nivedita Rao",
    requestedItem: "Ocrelizumab infusion",
    insurer: "Paramount",
    submittedOn: "22 Apr 2026",
    estimatedDecision: "26 Apr 2026",
    status: "Under Review",
  },
  {
    id: "PA-4448",
    patientName: "Ishaan Bhat",
    requestedItem: "IVIG - 2 g/kg",
    insurer: "CGHS",
    submittedOn: "21 Apr 2026",
    estimatedDecision: "25 Apr 2026",
    status: "Submitted",
  },
  {
    id: "PA-4441",
    patientName: "Sonia Pillai",
    requestedItem: "Natalizumab - initiation",
    insurer: "Vipul Medcorp",
    submittedOn: "20 Apr 2026",
    estimatedDecision: "24 Apr 2026",
    status: "Query Raised",
  },
];

export const SIMULATED_DASHBOARD_RECENT_OUTCOMES: RecentOutcome[] = [
  {
    id: "PA-4434",
    patientName: "Farhan Ali",
    requestedItem: "Levetiracetam continuation",
    decision: "Approved",
    turnaroundTime: "1.8 days",
  },
  {
    id: "PA-4429",
    patientName: "Ritika Jain",
    requestedItem: "Natalizumab - Cycle 2",
    decision: "Rejected",
    denialPreview: "Insufficient documentation of prior DMT failure",
  },
  {
    id: "PA-4424",
    patientName: "Pranav Das",
    requestedItem: "OnabotulinumtoxinA",
    decision: "Approved",
    turnaroundTime: "2.1 days",
  },
];

export const SIMULATED_JUSTIFICATION_DRAFT = `PRIOR AUTHORIZATION REQUEST - CLINICAL JUSTIFICATION

Patient: Aarohi Sen, 34F
Diagnosis: Relapsing-Remitting Multiple Sclerosis (RRMS) - ICD-10: G35
Requested Treatment: Natalizumab (Tysabri) 300mg IV - Cycle 3

CLINICAL SUMMARY
Patient presented in March 2023 with a first demyelinating episode
involving right optic neuritis and confirmed MS per McDonald Criteria
2017 on MRI (3 T2 periventricular lesions, 1 juxtacortical, 1 infratentorial,
positive VEPs). EDSS at baseline: 2.5.

PRIOR TREATMENT HISTORY
- Interferon beta-1a (Avonex) - initiated April 2023, discontinued
  November 2023 due to breakthrough relapse (EDSS progression to 3.5)
  and intolerance (persistent flu-like symptoms grade 2)
- Dimethyl fumarate - initiated December 2023, discontinued March 2024
  due to second breakthrough relapse with new T2 lesion on repeat MRI

MEDICAL NECESSITY
Given two documented relapses on two separate first-line DMTs with
objective radiological evidence of disease activity, escalation to
high-efficacy therapy is clinically indicated per MS Society of India
guidelines (2022) and ECTRIMS/EAN 2023 recommendations. Natalizumab
is the preferred high-efficacy agent in this patient given negative
JC virus antibody status (Index: 0.18, tested August 2024), absence
of active infections, and normal LFTs.

REQUESTED AUTHORIZATION
3 infusion cycles (monthly), with reassessment at 6 months.
Estimated cost per cycle: INR 62,000.

Treating Neurologist: Dr. Meera Nair, DM Neurology (AIIMS)
Registration No: MH-XXXX`;

export const SIMULATED_RISK_FLAGS: SimulatedRiskFlag[] = [
  {
    id: "jc-threshold",
    severity: "medium",
    title: "JC Virus Index Value Not Explicitly Compared to Threshold",
    description:
      "Medi Assist has rejected 34% of Natalizumab requests where JC antibody index was provided but not explicitly compared against the low-risk initiation threshold (<0.9).",
    impact:
      "Your draft mentions Index: 0.18 but does not explicitly state it falls below the threshold.",
    suggestedAddition:
      'JC antibody index 0.18 (below the 0.9 threshold established for low-risk Natalizumab initiation per Biogen prescribing guidelines), indicating low PML risk at this time.',
  },
  {
    id: "mri-date-reference",
    severity: "high",
    title: "MRI Report Not Referenced by Date",
    description:
      "Medi Assist requires a dated MRI report reference for all high-efficacy DMT requests.",
    impact:
      "This was the #1 denial reason for Natalizumab requests at Medi Assist in the last 90 days.",
    actionRequired: "Add MRI date and report accession number directly in the clinical summary.",
  },
];

export const SIMULATED_REJECTION = {
  id: "PA-4471",
  insurer: "Medi Assist",
  patient: "Aarohi Sen",
  requestedItem: "Natalizumab Cycle 3",
  reason:
    "Insufficient documentation of treatment failure on prior DMTs. Discontinuation reason for Dimethyl Fumarate not adequately substantiated.",
  analysis:
    "Medi Assist's stated reason maps to a known pattern: they require a physician attestation explicitly stating that DMF discontinuation was clinically driven, not patient-preference driven.",
  explanation:
    "Your original justification mentioned breakthrough relapse and new T2 lesion. However, Medi Assist criteria for escalation requests expects explicit physician-initiated discontinuation wording.",
};

export const SIMULATED_APPEAL_DRAFT = `APPEAL LETTER - PRIOR AUTHORIZATION RECONSIDERATION

Reference: PA-4471
Patient: Aarohi Sen, 34F
Requested Treatment: Natalizumab 300mg IV - Cycle 3

To: Medical Review Team, Medi Assist

I am submitting this clinical attestation in response to the denial notice citing
inadequate substantiation of prior treatment failure documentation.

PHYSICIAN ATTESTATION
The decision to discontinue Dimethyl Fumarate was physician-initiated based on
objective evidence of disease activity, specifically:
1) Clinical relapse despite therapy
2) New T2 lesion on follow-up MRI
3) Progression in disability burden

The discontinuation was not patient-preference driven.

Given two breakthrough events on two first-line DMTs, escalation to Natalizumab
remains medically necessary and aligned with accepted neurology guidelines.

Sincerely,
Dr. Meera Nair, DM Neurology
AIIMS`;

export const SIMULATED_INSIGHTS = {
  approvalRates: [
    { insurer: "Medi Assist", value: 88 },
    { insurer: "Paramount", value: 76 },
    { insurer: "Star Health", value: 61 },
    { insurer: "CGHS", value: 94 },
  ],
  topDenialReasons: [
    { reason: "Missing dated investigation references", cases: 6 },
    { reason: "Inadequate documentation of prior treatment failure", cases: 4 },
    { reason: "ICD-10 code mismatch with procedure", cases: 2 },
  ],
  learningLog: [
    {
      date: "Apr 23",
      note: "Updated Medi Assist / Natalizumab template to include explicit JC index threshold comparison after 2 recent approvals.",
    },
    {
      date: "Apr 19",
      note: "Flagged Star Health as high-scrutiny for Botox requests pending criteria review after approval rate drop from 74% to 55%.",
    },
    {
      date: "Apr 10",
      note: "Added physician-initiated discontinuation attestation block to all DMF to high-efficacy escalation requests.",
    },
  ],
};

export const SIMULATED_INSIGHTS_STRIP =
  "Your approval rate with Medi Assist for MS DMTs is 91% this month. Star Health is rejecting 40% of Botox requests - see pattern.";
