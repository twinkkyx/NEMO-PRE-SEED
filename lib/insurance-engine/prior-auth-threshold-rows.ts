/**
 * Prior-authorisation desk rows: neutral paraphrases of themes commonly described on each
 * insurer’s public cashless / claims / network pages — not copied policy wording.
 * Rows are tagged so NeMo can compile a dedicated PA checklist alongside clinical thresholds.
 */
import type { PolicyThresholdRow } from "@/lib/insurance-engine/policy-row-types";

const PA = ["prior_auth"] as const;

const STAR_CLAIMS = "https://www.starhealth.in/claims";
const STAR_CASHLESS = "https://www.starhealth.in/health-insurance/cashless-health-insurance/";
const STAR_NETWORK = "https://www.starhealth.in/network-hospitals";
const STAR_HOSP_LOOKUP = "https://www.starhealth.in/lookup/hospital/";
const STAR_FAQ = "https://www.starhealth.in/faqs";
const STAR_GRIEVANCE = "https://www.starhealth.in/grievance-redressal";
const STAR_TERMS_GUIDE = "https://www.starhealth.in/health-insurance/health-insurance-terms-and-coverage/";
const STAR_CONTACT = "https://www.starhealth.in/contact-us";

/** Star Health — breadth + depth for PA/cashless context (bind hints overlap real PA form vocabulary). */
export const STAR_PRIOR_AUTH_THRESHOLD_ROWS: PolicyThresholdRow[] = [
  {
    clauseRef: "SH-PA-CASHLESS-FLOW",
    ruleText:
      "Cashless hospitalisation generally runs through the hospital insurance desk with member ID and policy identifiers so the payer can confirm eligibility before bills are routed for settlement.",
    diagnosisHint: ["inpatient", "admission", "hospital", "cashless"],
    procedureHint: ["management", "surgery", "surgical", "procedure", "operative", "admission"],
    sourceUrl: STAR_CASHLESS,
    sourceTitle: "Star Health — cashless overview",
    tags: [...PA],
    weight: 1.05,
  },
  {
    clauseRef: "SH-PA-CLAIMS-DOCS",
    ruleText:
      "Claims and cashless desks typically expect a coherent packet: who the member is, what the planned or emergent care is, and supporting investigations aligned to that story.",
    diagnosisHint: ["acute", "elective", "emergency", "admission"],
    procedureHint: ["management", "surgery", "procedure", "claim", "authorization", "authorisation"],
    sourceUrl: STAR_CLAIMS,
    sourceTitle: "Star Health — claims",
    tags: [...PA],
    chartSignals: ["id_proof", "insurance_card"],
    weight: 1.15,
  },
  {
    clauseRef: "SH-PA-NETWORK-VERIFY",
    ruleText:
      "Before promising cashless, the facility is expected to sit on the insurer’s published network list for the member’s plan variant (network tools are maintained on the insurer site).",
    diagnosisHint: ["network", "cashless", "hospital"],
    procedureHint: ["management", "surgery", "admission", "inpatient"],
    sourceUrl: STAR_NETWORK,
    sourceTitle: "Star Health — network hospitals",
    tags: [...PA],
    weight: 1.1,
  },
  {
    clauseRef: "SH-PA-HOSP-LOOKUP",
    ruleText:
      "Hospitals and members often verify network status by name, city, or pincode using the insurer’s locator before raising the authorisation request.",
    procedureHint: ["network", "cashless", "locator", "hospital", "admission"],
    sourceUrl: STAR_HOSP_LOOKUP,
    sourceTitle: "Star Health — hospital lookup",
    tags: [...PA],
    weight: 1.0,
  },
  {
    clauseRef: "SH-PA-PLANNED-INTIMATION",
    ruleText:
      "For planned admissions, public-facing guidance stresses lining up paperwork and insurer / hospital coordination ahead of time rather than only at discharge.",
    diagnosisHint: ["elective", "planned", "scheduled", "symptomatic"],
    procedureHint: ["cholecystectomy", "herniorrhaphy", "cabg", "surgery", "procedure", "operative"],
    sourceUrl: STAR_CASHLESS,
    tags: [...PA],
    chartSignals: ["signed_surgery_note", "insurance_card", "id_proof"],
    weight: 1.2,
  },
  {
    clauseRef: "SH-PA-EMERGENCY-ROUTE",
    ruleText:
      "Emergency pathways still need rapid identification, card verification, and a time-stamped clinical reason for admission that matches the urgency narrative.",
    diagnosisHint: ["emergency", "acute", "er ", "appendicit", "sepsis", "stroke"],
    procedureHint: ["appendectomy", "emergency", "exploration", "management", "surgery"],
    sourceUrl: STAR_CLAIMS,
    tags: [...PA],
    chartSignals: ["id_proof", "insurance_card", "labs_near_admission"],
    weight: 1.25,
  },
  {
    clauseRef: "SH-PA-FAQ-CHANNELS",
    ruleText:
      "Members may use published FAQ and helpline channels for claim timing and documentation questions; the PA packet should still stand alone for desk review.",
    procedureHint: ["claim", "cashless", "authorization", "authorisation", "documentation"],
    sourceUrl: STAR_FAQ,
    sourceTitle: "Star Health — FAQs",
    tags: [...PA],
    weight: 0.85,
  },
  {
    clauseRef: "SH-PA-GRIEVANCE-ESCALATION",
    ruleText:
      "If authorisation or settlement stalls, insurers publish grievance steps; PA teams should log reference IDs and timelines consistent with those public processes.",
    diagnosisHint: ["grievance", "complaint", "delay", "escalat"],
    procedureHint: ["authorization", "authorisation", "claim", "cashless"],
    sourceUrl: STAR_GRIEVANCE,
    tags: [...PA],
    weight: 0.75,
  },
  {
    clauseRef: "SH-PA-COVERAGE-TERMS",
    ruleText:
      "Desk reviewers cross-check sum insured, co-pay, and network vs non-network concepts described in consumer-facing coverage guides — the PA should not contradict the card/plan stub.",
    procedureHint: ["management", "surgery", "procedure", "inpatient"],
    sourceUrl: STAR_TERMS_GUIDE,
    sourceTitle: "Star Health — terms & coverage guide",
    tags: [...PA],
    chartSignals: ["insurance_card"],
    weight: 1.0,
  },
  {
    clauseRef: "SH-PA-CONTACT-AUDIT",
    ruleText:
      "When timelines matter, the packet should note how the hospital reached the insurer (channel + timestamp) using published contact paths.",
    procedureHint: ["authorization", "authorisation", "cashless", "follow-up", "extension"],
    sourceUrl: STAR_CONTACT,
    tags: [...PA],
    weight: 0.8,
  },
];

const HDFC_CLAIM = "https://www.hdfcergo.com/claim/register-health-insurance-claim";
const HDFC_CLAIM_PDF = "https://www.hdfcergo.com/docs/default-source/documents/claim-process-document.pdf";
const HDFC_CASHLESS_PAGE = "https://www.hdfcergo.com/health-insurance/cashless-health-insurance";
const HDFC_LOCATOR = "https://www.hdfcergo.com/locators/cashless-hospitals-networks";
const HDFC_GRIEVANCE = "https://www.hdfcergo.com/customer-voice/grievances";

/** HDFC Ergo — breadth + depth for PA/cashless context. */
export const HDFC_PRIOR_AUTH_THRESHOLD_ROWS: PolicyThresholdRow[] = [
  {
    clauseRef: "HE-PA-REGISTER-CLAIM",
    ruleText:
      "Public claim-registration material describes starting hospitalisation claims with member and admission identifiers and assembling investigation plus discharge paperwork for review.",
    diagnosisHint: ["admission", "inpatient", "hospital", "acute", "elective"],
    procedureHint: ["management", "surgery", "procedure", "claim", "cashless", "authorization", "authorisation"],
    sourceUrl: HDFC_CLAIM,
    sourceTitle: "HDFC Ergo — register health claim",
    tags: [...PA],
    chartSignals: ["id_proof", "insurance_card"],
    weight: 1.15,
  },
  {
    clauseRef: "HE-PA-CLAIM-PDF-WALKTHROUGH",
    ruleText:
      "The published claim-process PDF is a desk-friendly map of typical steps and documents; PA teams align attachments to that flow without pasting proprietary wording into the case file.",
    procedureHint: ["claim", "documentation", "authorization", "authorisation", "packet"],
    sourceUrl: HDFC_CLAIM_PDF,
    tags: [...PA],
    weight: 1.05,
  },
  {
    clauseRef: "HE-PA-CASHLESS-OVERVIEW",
    ruleText:
      "Cashless pages emphasise presenting the health card and valid ID at a network hospital and working through the hospital–insurer coordination for authorisation.",
    procedureHint: ["cashless", "network", "admission", "surgery", "management"],
    sourceUrl: HDFC_CASHLESS_PAGE,
    tags: [...PA],
    chartSignals: ["id_proof", "insurance_card"],
    weight: 1.1,
  },
  {
    clauseRef: "HE-PA-NETWORK-LOCATOR",
    ruleText:
      "Network verification is expected against the insurer’s locator (city / state / pin / hospital name) before treating cashless as assured for that episode.",
    diagnosisHint: ["network", "cashless"],
    procedureHint: ["admission", "surgery", "management", "inpatient", "locator"],
    sourceUrl: HDFC_LOCATOR,
    sourceTitle: "HDFC Ergo — cashless hospital locator",
    tags: [...PA],
    weight: 1.1,
  },
  {
    clauseRef: "HE-PA-PLANNED-VS-EMERGENCY",
    ruleText:
      "Consumer-facing copy distinguishes planned vs emergency hospitalisation for how quickly the insurer should be looped in; the PA narrative and timestamps should match the pathway chosen.",
    diagnosisHint: ["emergency", "acute", "elective", "planned", "scheduled"],
    procedureHint: ["management", "surgery", "procedure", "emergency", "admission"],
    sourceUrl: HDFC_CLAIM,
    tags: [...PA],
    weight: 1.2,
  },
  {
    clauseRef: "HE-PA-NARRATIVE-MEDNECESSITY",
    ruleText:
      "The public claim journey stresses a connected clinical story (what failed outside hospital, what tests show now, why this admission or procedure) rather than a bare procedure code.",
    diagnosisHint: ["failure", "worsening", "persistent", "severe", "uncontrolled"],
    procedureHint: ["management", "surgery", "procedure", "inpatient"],
    sourceUrl: HDFC_CLAIM,
    tags: [...PA],
    chartSignals: ["labs_near_admission", "signed_surgery_note", "signed_cardiology_note"],
    weight: 1.25,
  },
  {
    clauseRef: "HE-PA-STAY-MODIFIER",
    ruleText:
      "Extensions of stay or change in procedure tier usually need an updated authorisation or insurer-facing amendment trail aligned to the same public desk expectations.",
    procedureHint: ["extension", "icu", "revision", "upgrade", "change", "prolonged"],
    sourceUrl: HDFC_CLAIM_PDF,
    tags: [...PA],
    weight: 1.05,
  },
  {
    clauseRef: "HE-PA-GRIEVANCE",
    ruleText:
      "Published grievance routes apply when PA or claims handling misses SLA; capture ticket IDs and escalation levels described on the insurer’s customer-voice pages.",
    diagnosisHint: ["grievance", "complaint", "delay", "escalat"],
    procedureHint: ["authorization", "authorisation", "claim"],
    sourceUrl: HDFC_GRIEVANCE,
    tags: [...PA],
    weight: 0.75,
  },
];
