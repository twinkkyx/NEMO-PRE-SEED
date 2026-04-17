/**
 * Official insurer pages this prototype paraphrases — not full policy text.
 * Always verify wording and eligibility on the live site before production use.
 */
import type { PrototypeInsurer } from "@/lib/mock-ehr/merge-pa-form";

export type PolicyOfficialReference = {
  title: string;
  /** Public HTTPS URL on the insurer’s site */
  url: string;
  /** Short neutral summary of what the page covers (not a copy-paste of policy wording). */
  summary: string;
};

function dedupeRefsByUrl(refs: PolicyOfficialReference[]): PolicyOfficialReference[] {
  const seen = new Set<string>();
  return refs.filter((r) => {
    const k = r.url.trim();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** Star Health — claims, cashless, network, help, and member-facing policy/PA themes. */
export const STAR_HEALTH_OFFICIAL_REFERENCES: PolicyOfficialReference[] = dedupeRefsByUrl([
  {
    title: "Star Health — Claims (cashless & reimbursement)",
    url: "https://www.starhealth.in/claims",
    summary:
      "Describes how members use cashless treatment at network hospitals and how reimbursement claims are registered, with emphasis on completing insurer and hospital formalities.",
  },
  {
    title: "Star Health — Cashless hospitalisation overview",
    url: "https://www.starhealth.in/health-insurance/cashless-health-insurance/",
    summary:
      "Explains cashless access at networked facilities and the general flow hospitals follow with the insurer before and during admission.",
  },
  {
    title: "Star Health — Network hospitals (India)",
    url: "https://www.starhealth.in/network-hospitals",
    summary: "Directory-style view of network hospitals used to confirm whether cashless may apply at a given facility.",
  },
  {
    title: "Star Health — Hospital lookup",
    url: "https://www.starhealth.in/lookup/hospital/",
    summary: "Search by hospital name, city, or pincode to validate network participation before raising authorisation.",
  },
  {
    title: "Star Health — FAQs",
    url: "https://www.starhealth.in/faqs",
    summary: "Member FAQs including claims-related categories; useful for timing and documentation expectations at a high level.",
  },
  {
    title: "Star Health — Grievance redressal",
    url: "https://www.starhealth.in/grievance-redressal",
    summary: "Formal grievance handling and escalation paths when authorisation or claims service levels slip.",
  },
  {
    title: "Star Health — Health insurance terms & coverage (consumer guide)",
    url: "https://www.starhealth.in/health-insurance/health-insurance-terms-and-coverage/",
    summary: "Plain-language overview of common terms (sum insured, co-pay, network vs non-network) that PA narratives should stay consistent with.",
  },
  {
    title: "Star Health — Contact us",
    url: "https://www.starhealth.in/contact-us",
    summary: "Published helpline and contact channels for follow-up when authorisation is pending or disputed.",
  },
]);

/** HDFC Ergo — claims registration, cashless, network, and servicing. */
export const HDFC_ERGO_OFFICIAL_REFERENCES: PolicyOfficialReference[] = dedupeRefsByUrl([
  {
    title: "HDFC Ergo — Register a health insurance claim",
    url: "https://www.hdfcergo.com/claim/register-health-insurance-claim",
    summary:
      "Outlines how to start a hospitalisation claim (including cashless through the hospital where applicable), timelines for notifying the insurer, and the types of documents typically gathered for review.",
  },
  {
    title: "HDFC Ergo — Claim process (PDF)",
    url: "https://www.hdfcergo.com/docs/default-source/documents/claim-process-document.pdf",
    summary:
      "Published walkthrough of claim steps; useful for understanding how investigation reports, discharge paperwork, and ID are usually handled in the desk process.",
  },
  {
    title: "HDFC Ergo — Cashless health insurance overview",
    url: "https://www.hdfcergo.com/health-insurance/cashless-health-insurance",
    summary: "Describes cashless hospitalisation at network hospitals and the role of the health card and hospital insurance desk.",
  },
  {
    title: "HDFC Ergo — Cashless hospitals network (locator)",
    url: "https://www.hdfcergo.com/locators/cashless-hospitals-networks",
    summary: "Locator to confirm network status by geography or hospital name before treating cashless as available for the plan.",
  },
  {
    title: "HDFC Ergo — Grievances (customer voice)",
    url: "https://www.hdfcergo.com/customer-voice/grievances",
    summary: "Structured grievance intake and escalation when PA or claims handling misses published expectations.",
  },
]);

export function officialReferencesForInsurer(insurer: PrototypeInsurer): PolicyOfficialReference[] {
  return insurer === "HDFC Ergo" ? HDFC_ERGO_OFFICIAL_REFERENCES : STAR_HEALTH_OFFICIAL_REFERENCES;
}
