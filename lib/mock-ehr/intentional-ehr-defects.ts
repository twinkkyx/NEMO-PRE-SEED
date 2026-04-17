/**
 * Intentionally imperfect mock charts used to demo PA / eligibility “no” paths.
 * Keep in sync with `MOCK_EHR_AUTHORING_FIXTURES` in `core-patients.ts`.
 */
export type IntentionalDefectEntry = {
  uhid: string;
  mrn: string;
  patientName: string;
  insurerOnFile: string;
  defects: {
    summary: string;
    /** Threshold rule ids in `lib/insurance-engine/rules.ts` expected to answer “no” when applicable */
    likelyThresholdIds: string[];
  }[];
};

export const INTENTIONAL_EHR_DEFECTS: IntentionalDefectEntry[] = [
  {
    uhid: "UHID-CH-8821",
    mrn: "CGH-IPD-44102",
    patientName: "Ritika Sharma",
    insurerOnFile: "Star Health",
    defects: [
      {
        summary:
          "Abdominal ultrasound and CT abdomen both dated 2026-03-08 (stale). For Star + cholecystectomy pathway the engine requires USG or CT within 15 days of the eligibility as-of date; latest scan is too old.",
        likelyThresholdIds: ["t-sh-imaging"],
      },
    ],
  },
  {
    uhid: "UHID-CAD-4401",
    mrn: "CGH-CV-90331",
    patientName: "R. Natarajan",
    insurerOnFile: "Star Health",
    defects: [
      {
        summary:
          "Diagnostic coronary angiography document removed from the chart. CABG-style cases require an ANGIOGRAPHY report on file (t-cardiac-angio).",
        likelyThresholdIds: ["t-cardiac-angio"],
      },
    ],
  },
  {
    uhid: "UHDFC-PE-2211",
    mrn: "CGH-RES-66033",
    patientName: "Daniel Thomas",
    insurerOnFile: "HDFC Ergo",
    defects: [
      {
        summary:
          "Government ID (ID_PROOF) document removed from chart. KYC rule requires both photo ID and insurance card attachments (t-kyc-docs).",
        likelyThresholdIds: ["t-kyc-docs"],
      },
    ],
  },
  {
    uhid: "UHID-TKA-3311",
    mrn: "CGH-ORT-11009",
    patientName: "Lakshmi Devi",
    insurerOnFile: "Star Health",
    defects: [
      {
        summary:
          "Orthopaedic surgery pre-op note marked unsigned (signed: false). Star surgical pathway expects a signed surgeon-style note (t-sh-surgeon).",
        likelyThresholdIds: ["t-sh-surgeon"],
      },
    ],
  },
  {
    uhid: "UHID-APP-1199",
    mrn: "CGH-ER-22001",
    patientName: "Kiran Desai",
    insurerOnFile: "HDFC Ergo",
    defects: [
      {
        summary:
          "Insurance card scan removed from documents. Chart already had no ID_PROOF scan; with card removed, HDFC KYC line fails (both ID and card required).",
        likelyThresholdIds: ["t-kyc-docs"],
      },
    ],
  },
];
