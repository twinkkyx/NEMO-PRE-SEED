/**
 * Mock insurance product metadata — replace with payer API / policy JSON in production.
 * Threshold checks are compiled from the insurer policy bank (`policy-databank.ts`) and replayed in `policy-threshold-evaluate.ts`.
 */

export type MockProductLine = {
  insurer: string;
  productCode: string;
  productName: string;
  sumInsuredExample: string;
  /** Human-readable PA checklist id */
  guidelinePackId: string;
  /** Key thresholds surfaced to the desk (summaries) */
  headlineThresholds: string[];
};

export const MOCK_PRODUCT_LINES: MockProductLine[] = [
  {
    insurer: "Star Health",
    productCode: "STAR-FOP-24",
    productName: "Family Optima",
    sumInsuredExample: "₹10L — surgical sub-limit 80%",
    guidelinePackId: "SH-PA-SURG-2026.1",
    headlineThresholds: [
      "Imaging for surgical PA: within 15 days of cashless request anchor",
      "Baseline labs within 7 days of admission",
      "Signed surgical opinion mandatory for cholecystectomy / hernia class B procedures",
    ],
  },
  {
    insurer: "Star Health",
    productCode: "STAR-CAR-22",
    productName: "Cardiac Care",
    sumInsuredExample: "₹15L — cardiac surgery rider",
    guidelinePackId: "SH-PA-CV-2025.4",
    headlineThresholds: [
      "Diagnostic angiography within 90 days of CABG PA",
      "Anaesthesia fitness + cardiology + CTVS concurrence on file",
      "Echo LVEF and renal panel within admission window",
    ],
  },
  {
    insurer: "HDFC Ergo",
    productCode: "HDFC-OPTIMA-24",
    productName: "Optima Restore",
    sumInsuredExample: "₹8L — proportional room rent",
    guidelinePackId: "HDFC-PA-IPD-2026.2",
    headlineThresholds: [
      "Medical necessity must be diagnosis-specific: disease pathway, objective findings, and why this exact intervention is needed now (tumor cases include site/stage + histopathology linkage)",
      "Procedure text must map to schedule bucket (synonym table in engine)",
      "Network hospital + active endorsement simulated in eligibility stub",
    ],
  },
  {
    insurer: "New India",
    productCode: "NI-FLOAT-21",
    productName: "Floater Supreme",
    sumInsuredExample: "₹12L",
    guidelinePackId: "NI-PA-CHKL-2025.9",
    headlineThresholds: ["Exclusion index pass for declared ICD-10 block", "Investigation recency table for surgical admissions"],
  },
  {
    insurer: "United India",
    productCode: "UI-PLAT-20",
    productName: "Platinum",
    sumInsuredExample: "₹9L",
    guidelinePackId: "UI-SURG-RULES-2026.0",
    headlineThresholds: ["Second opinion flag for select orthopaedic / cardiac DRGs", "Fitness for anaesthesia where surgery > 2h"],
  },
  {
    insurer: "Bajaj Allianz",
    productCode: "BAJ-HS-23",
    productName: "Health Guard",
    sumInsuredExample: "₹7L — package caps",
    guidelinePackId: "BAJ-PA-MOD3-2026.1",
    headlineThresholds: ["Package cap vs estimate variance < mock tolerance", "Implant heads declared when applicable"],
  },
];

export function productsForInsurer(insurer: string): MockProductLine[] {
  return MOCK_PRODUCT_LINES.filter((p) => p.insurer === insurer);
}
