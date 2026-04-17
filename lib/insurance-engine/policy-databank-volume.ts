/**
 * Additional policy booklets and threshold rows for prototype depth.
 * Merged into the main Star / HDFC banks in `policy-databank.ts`.
 */
import type { PolicyThresholdRow } from "@/lib/insurance-engine/policy-row-types";

const PA = ["prior_auth"] as const;

export const VOLUME_STAR_BOOKLETS: { title: string; body: string }[] = [
  {
    title: "Day-care endoscopy & short-stay carve-outs",
    body: "Procedures billed as day-care must match tariff tables for scope duration, sedation tier, and recovery time. If the patient converts to true IPD, the amendment should cite vitals, consultant decision time, and revised estimate lines.",
  },
  {
    title: "Dialysis & renal replacement riders",
    body: "Chronic dialysis sessions and acute dialysis in AKI use different schedule lines; vascular access complications may bundle differently from sepsis management. PA text should name the access type and whether the session is scheduled vs emergent.",
  },
  {
    title: "Oncology supportive care & growth factors",
    body: "G-CSF and IV iron often need prior lines of therapy documented; neutrophil counts and cycle day should appear on the same date window as the pharmacy request.",
  },
  {
    title: "Maternity rider — LSCS vs trial of labour",
    body: "Elective caesarean narratives should separate maternal request from obstetric indication; TOLAC packets need prior scar type, last delivery mode, and consent timing.",
  },
  {
    title: "Psychiatric IPD — legal hold & capacity",
    body: "Where applicable, involuntary admission documentation and capacity assessment timestamps should align with medication orders; insurers may reject packets that only contain nursing flowsheet shorthand.",
  },
  {
    title: "Rehabilitation & physiotherapy caps",
    body: "Post-orthopaedic rehab days may be capped; the PA should state weight-bearing status, PT evaluation date, and expected functional milestones rather than generic 'physio continued'.",
  },
  {
    title: "Air ambulance & inter-hospital transfer",
    body: "Transfer clauses expect origin hospital summary, receiving hospital acceptance, and clinical stability for transport; cost estimates should split flight vs ground legs when both appear.",
  },
  {
    title: "Prosthesis & orthotic add-ons",
    body: "Custom braces and prosthetic components need item-level schedule mapping; generic 'implant' language without SKU or tariff line triggers rework in many desk simulations.",
  },
  {
    title: "Burn care package stratification",
    body: "Burn admissions are typically stratified by TBSA, depth, inhalational injury risk, and infection burden. Narratives should include severity grading and theatre requirement timeline.",
  },
  {
    title: "Paediatric ICU escalation markers",
    body: "For PICU transitions, payer desks often expect objective escalation markers (respiratory support level, vasoactive requirement, serial vitals) instead of broad wording like 'clinically unstable'.",
  },
  {
    title: "Transfusion-heavy pathways",
    body: "When transfusions are central to the admission, packets should note trigger thresholds, blood component type, and consultant rationale to avoid later utilisation queries.",
  },
  {
    title: "Neuromonitoring and post-op surveillance",
    body: "High-acuity neuro pathways generally require post-op neurological exam cadence and imaging checkpoints; vague observation notes may be treated as insufficient.",
  },
];

export const VOLUME_HDFC_BOOKLETS: { title: string; body: string }[] = [
  {
    title: "Restore — restore benefit & reinstatement stub",
    body: "When sum insured is reinstated after a claim, the PA should reference endorsement effective dates so the desk does not apply an older entitlement snapshot.",
  },
  {
    title: "Critical illness rider vs IPD surgical line",
    body: "Lump-sum CI riders are adjudicated on diagnosis definitions distinct from IPD surgical cashless; the packet should not blur pathology report wording across both benefit types.",
  },
  {
    title: "Home health & domiciliary care",
    body: "Domiciliary nursing visits require physician prescription dates, visit frequency, and clinical goals; open-ended 'home care' without frequency is a common return reason.",
  },
  {
    title: "Bariatric & metabolic surgery schedule",
    body: "Metabolic surgery lines often require documented BMI trajectory, comorbidity list, and multidisciplinary assessment dates within published windows.",
  },
  {
    title: "Sterilisation & family-planning riders",
    body: "Sterilisation procedures may need consent and interval documentation separate from obstetric delivery records; mixing LSCS and tubal ligation narratives without timestamps confuses schedule mapping.",
  },
  {
    title: "International second opinion add-on",
    body: "When a rider covers remote opinion only, the PA must not bundle IPD room rent into the same request; separate authorisation IDs keep audit trails clean.",
  },
  {
    title: "Wellness vs curative carve-out",
    body: "Screening packages and wellness visits are frequently excluded from IPD surgical authorisation; chief complaint and admission class must match curative intent.",
  },
  {
    title: "Subrogation & third-party liability stub",
    body: "Road traffic injury cases may need FIR / MLC references and TPL flags before final cashless; PA narrative should state whether police intimation exists.",
  },
  {
    title: "High-cost biologics governance",
    body: "Biologic therapies in IPD settings often require prior treatment-line context, biomarker anchors, and dosing cadence tied to consultant plan notes.",
  },
  {
    title: "Neonatal and maternal linked admissions",
    body: "Mother-newborn linked episodes should clearly separate charge domains and admission classes to avoid cross-linking denials at pre-auth and final settlement.",
  },
  {
    title: "Complex wound and VAC therapy pathways",
    body: "Negative-pressure wound therapy requests usually need wound dimensions, contamination status, debridement chronology, and expected review cadence.",
  },
  {
    title: "Cardiac device and consumable traceability",
    body: "For pacemakers and cardiac consumables, serial numbers or tariff family mapping should be documented early so authorisation and final bill logic remain aligned.",
  },
];

export const VOLUME_STAR_THRESHOLDS: PolicyThresholdRow[] = [
  {
    clauseRef: "SH-VOL-DAYCARE-MAP",
    ruleText:
      "Day-care scope procedures should map to an explicit day-care tariff line; if the patient is reclassified to IPD, the desk expects a time-stamped clinical reason and revised estimate.",
    diagnosisHint: ["endoscop", "colonoscop", "cystoscopy", "dialysis", "chemotherapy"],
    procedureHint: ["scope", "colonoscopy", "endoscopy", "day care", "day-care"],
    weight: 1.05,
  },
  {
    clauseRef: "SH-VOL-RENAL-ACCESS",
    ruleText:
      "Renal replacement requests should name vascular access type and whether dialysis is scheduled maintenance vs acute rescue, so schedule lines are not crossed.",
    diagnosisHint: ["kidney", "renal", "dialysis", "aki", "ckd"],
    procedureHint: ["dialysis", "catheter", "fistula"],
    weight: 1.08,
  },
  {
    clauseRef: "SH-VOL-MAT-LSCS",
    ruleText:
      "Elective caesarean packets benefit from clear separation of maternal request documentation from obstetric indications and gestational age confirmation.",
    diagnosisHint: ["pregnancy", "gravida", "lscs", "caesarean", "cesarean"],
    procedureHint: ["lscs", "caesarean", "cesarean", "c-section"],
    weight: 1.02,
  },
  {
    clauseRef: "SH-VOL-ONC-COUNTS",
    ruleText:
      "Supportive oncology drugs often need same-date or adjacent-date labs (ANC, platelets) aligned to the cycle day referenced in the oncology note.",
    diagnosisHint: ["neutropenia", "chemotherapy", "oncology", "febrile"],
    procedureHint: ["filgrastim", "pegfilgrastim", "chemotherapy", "cycle"],
    chartSignals: ["labs_near_admission"],
    weight: 1.12,
  },
  {
    clauseRef: "SH-VOL-PSYCH-CAP",
    ruleText:
      "Psychiatric inpatient authorisation may expect legal hold or capacity documentation timestamps to align with sedating medication orders where applicable.",
    diagnosisHint: ["delirium", "psychiatr", "suicidal", "overdose"],
    procedureHint: ["admission", "detox", "management"],
    weight: 0.95,
  },
  {
    clauseRef: "SH-VOL-TRANSFER-AIR",
    ruleText:
      "Inter-hospital transfers should attach both origin summary and receiving acceptance; air legs need stability narrative suitable for transport medicine review.",
    diagnosisHint: ["transfer", "referral", "icu", "sepsis", "stroke"],
    procedureHint: ["transfer", "icu", "ventilator"],
    tags: [...PA],
    weight: 1.0,
  },
  {
    clauseRef: "SH-VOL-ORTHO-PT",
    ruleText:
      "Post-operative physiotherapy authorisations read better when weight-bearing status, PT evaluation date, and expected milestones are explicit.",
    diagnosisHint: ["fracture", "knee", "hip", "ortho", "arthroplasty"],
    procedureHint: ["physiotherapy", "rehab", "arthroplasty", "tkr", "thr"],
    weight: 1.03,
  },
  {
    clauseRef: "SH-VOL-PROS-SKU",
    ruleText:
      "High-cost orthotics and prosthetics should reference schedule SKU or tariff family; generic implant wording alone is often insufficient for first-pass desk review.",
    diagnosisHint: ["fracture", "amputation", "orthotic"],
    procedureHint: ["prosthesis", "brace", "implant"],
    weight: 1.06,
  },
  {
    clauseRef: "SH-VOL-PE-DVT",
    ruleText:
      "Venous thromboembolism management may require imaging concordance and anticoagulation plan dates within the same admission episode as the PA anchor.",
    diagnosisHint: ["pulmonary embol", "dvt", "thrombosis", "pe "],
    procedureHint: ["anticoagulation", "heparin", "thrombolysis"],
    chartSignals: ["imaging_recency_15d", "labs_near_admission"],
    weight: 1.14,
  },
  {
    clauseRef: "SH-VOL-STROKE-NEURO",
    ruleText:
      "Stroke pathway authorisation benefits from time-last-known-well, imaging modality, and neurology hand-off timestamps in one contiguous narrative.",
    diagnosisHint: ["stroke", "mca", "neuro"],
    procedureHint: ["thrombolysis", "thrombectomy", "admission"],
    chartSignals: ["labs_near_admission"],
    weight: 1.18,
  },
  {
    clauseRef: "SH-VOL-PNEU-SEV",
    ruleText:
      "Severe pneumonia IPD requests should tie oxygen requirement, scores or vitals trends, and antibiotic start time to the reason-for-admission paragraph.",
    diagnosisHint: ["pneumonia", "respiratory", "hypox"],
    procedureHint: ["oxygen", "hfnc", "icu", "management"],
    chartSignals: ["labs_near_admission"],
    weight: 1.07,
  },
  {
    clauseRef: "SH-VOL-DM-KETO",
    ruleText:
      "Diabetic ketosis admissions should show anion gap trend, insulin protocol start, and endocrine consult timing when the plan spans ICU and ward.",
    diagnosisHint: ["ketosis", "dka", "diabetes", "hypergly"],
    procedureHint: ["insulin", "icu", "management"],
    chartSignals: ["labs_near_admission"],
    weight: 1.09,
  },
  {
    clauseRef: "SH-VOL-BURN-SEVERITY",
    ruleText:
      "Burn and high-acuity skin injury requests should include severity framing (extent/depth/infection status) and consultant-stamped care escalation notes.",
    diagnosisHint: ["burn", "sjs", "toxic epidermal", "skin detachment"],
    procedureHint: ["debridement", "icu", "grafting", "wound care"],
    chartSignals: ["signed_surgery_note", "labs_near_admission"],
    weight: 1.12,
  },
  {
    clauseRef: "SH-VOL-PICU-ESC",
    ruleText:
      "Paediatric escalation narratives should tie respiratory support or hemodynamic support progression to time-stamped bedside assessments.",
    diagnosisHint: ["paediatric", "pediatric", "neonatal", "shock"],
    procedureHint: ["icu", "ventilation", "high dependency"],
    chartSignals: ["labs_near_admission"],
    weight: 1.08,
  },
  {
    clauseRef: "SH-VOL-TRANSFUSION-TRACE",
    ruleText:
      "Transfusion-heavy admissions should show trigger thresholds, blood component rationale, and consultant sign-off trail for utilisation review.",
    diagnosisHint: ["anaemia", "hemorrhage", "haemorrhage", "thrombocytopenia"],
    procedureHint: ["transfusion", "prbc", "platelet", "ffp"],
    chartSignals: ["labs_near_admission", "signed_surgery_note"],
    weight: 1.06,
  },
  {
    clauseRef: "SH-VOL-NEURO-SURV",
    ruleText:
      "Neurosurgical and acute neuro pathways should align postoperative neuro checks with imaging milestones and consultant attestation.",
    diagnosisHint: ["stroke", "subdural", "neuro", "head injury"],
    procedureHint: ["craniotomy", "evacuation", "icu", "monitoring"],
    chartSignals: ["imaging_recency_15d", "signed_surgery_note"],
    weight: 1.14,
  },
];

export const VOLUME_HDFC_THRESHOLDS: PolicyThresholdRow[] = [
  {
    clauseRef: "HDFC-VOL-RESTORE-DATE",
    ruleText:
      "When reinstatement or restore benefits apply, endorsement effective dates on the card snapshot should match the eligibility engine’s active window.",
    diagnosisHint: ["admission", "claim", "cashless"],
    procedureHint: ["surgery", "management", "procedure"],
    tags: [...PA],
    weight: 1.02,
  },
  {
    clauseRef: "HDFC-VOL-CI-VS-IPD",
    ruleText:
      "Critical illness lump-sum definitions differ from IPD surgical cashless; pathology wording should not be reused across both benefit types without clarification.",
    diagnosisHint: ["malignancy", "cancer", "tumor", "tumour"],
    procedureHint: ["surgery", "resection", "chemotherapy"],
    weight: 1.0,
  },
  {
    clauseRef: "HDFC-VOL-HOMECARE",
    ruleText:
      "Domiciliary care authorisations should state visit frequency, prescriber date, and measurable goals; open-ended nursing orders trigger clarification loops.",
    diagnosisHint: ["home", "postoperative", "bedridden"],
    procedureHint: ["nursing", "dressing", "injection"],
    weight: 0.98,
  },
  {
    clauseRef: "HDFC-VOL-BARI-MULTI",
    ruleText:
      "Metabolic surgery lines typically expect BMI history, comorbidity inventory, and multidisciplinary assessment dates in a single indexed packet.",
    diagnosisHint: ["obesity", "bariatric", "metabolic"],
    procedureHint: ["sleeve", "gastric bypass", "bariatric"],
    chartSignals: ["signed_surgery_note", "labs_near_admission"],
    weight: 1.11,
  },
  {
    clauseRef: "HDFC-VOL-RTI-MLC",
    ruleText:
      "Road traffic injury pathways may need MLC / police intimation references and third-party liability flags before final cashless settlement narratives.",
    diagnosisHint: ["rta", "accident", "trauma", "polytrauma"],
    procedureHint: ["surgery", "fixation", "icu"],
    tags: [...PA],
    weight: 1.05,
  },
  {
    clauseRef: "HDFC-VOL-WELLNESS",
    ruleText:
      "Wellness and screening visits are often carved out from curative IPD surgical authorisation; admission class and chief complaint must align with curative intent.",
    diagnosisHint: ["screening", "health check"],
    procedureHint: ["package", "screening"],
    weight: 0.9,
  },
  {
    clauseRef: "HDFC-VOL-SEPSIS-BUNDLE",
    ruleText:
      "Severe sepsis IPD authorisation reads stronger when lactate trends, fluid bolus times, and source-control plan references share timestamps with consultant notes.",
    diagnosisHint: ["sepsis", "septic", "shock"],
    procedureHint: ["icu", "vasopressor", "source control"],
    chartSignals: ["labs_near_admission", "signed_surgery_note"],
    weight: 1.16,
  },
  {
    clauseRef: "HDFC-VOL-AKI-NEPH",
    ruleText:
      "Acute kidney injury requests should tie creatinine deltas to urine output monitoring and nephrology input dates when dialysis is contemplated.",
    diagnosisHint: ["aki", "kidney", "renal", "creatinine"],
    procedureHint: ["dialysis", "management", "icu"],
    chartSignals: ["labs_near_admission"],
    weight: 1.1,
  },
  {
    clauseRef: "HDFC-VOL-ASTHMA-ABG",
    ruleText:
      "Severe asthma exacerbation admissions benefit from ABG or peak flow trajectory tied to bronchodilator protocol escalation in the same 24h window as the PA anchor.",
    diagnosisHint: ["asthma", "exacerbation", "wheeze"],
    procedureHint: ["oxygen", "niv", "bipap", "management"],
    chartSignals: ["labs_near_admission"],
    weight: 1.08,
  },
  {
    clauseRef: "HDFC-VOL-UTI-SOURCE",
    ruleText:
      "Complicated UTI or urosepsis packets should name culture sensitivities and catheter status when applicable, so antibiotic escalation is auditable.",
    diagnosisHint: ["uti", "pyelonephritis", "urosepsis"],
    procedureHint: ["antibiotic", "admission", "icu"],
    chartSignals: ["labs_near_admission"],
    weight: 1.04,
  },
  {
    clauseRef: "HDFC-VOL-COPD-NIV",
    ruleText:
      "Type II respiratory failure narratives should link pH / pCO₂ trends to NIV settings changes and consultant review times.",
    diagnosisHint: ["copd", "respiratory failure", "hypercap"],
    procedureHint: ["niv", "bipap", "icu"],
    chartSignals: ["labs_near_admission"],
    weight: 1.12,
  },
  {
    clauseRef: "HDFC-VOL-GERI-CAM",
    ruleText:
      "Geriatric delirium bundles should connect CAM or severity scores to medication reconciliation and infection work-up dates.",
    diagnosisHint: ["delirium", "dementia", "geriatric"],
    procedureHint: ["management", "admission"],
    weight: 1.01,
  },
  {
    clauseRef: "HDFC-VOL-BIOLOGIC-LINE",
    ruleText:
      "Biologic or high-cost infusion admissions should state prior treatment-line failure and biomarker context before dose authorisation is considered complete.",
    diagnosisHint: ["autoimmune", "rheumatoid", "inflammatory", "oncology"],
    procedureHint: ["biologic", "infusion", "monoclonal", "therapy"],
    chartSignals: ["labs_near_admission", "signed_surgery_note"],
    weight: 1.09,
  },
  {
    clauseRef: "HDFC-VOL-MAT-NEONATAL-LINK",
    ruleText:
      "Maternal and neonatal linked episodes should keep admission classes and package lines separated to avoid cross-ledger mismatch.",
    diagnosisHint: ["pregnancy", "postpartum", "pre-eclampsia", "newborn"],
    procedureHint: ["lscs", "delivery", "nicu", "observation"],
    tags: [...PA],
    weight: 1.03,
  },
  {
    clauseRef: "HDFC-VOL-WOUND-VAC",
    ruleText:
      "Advanced wound therapy requests should specify wound dimensions, contamination status, and review cadence in consultant documentation.",
    diagnosisHint: ["wound", "ulcer", "gangrene", "diabetic foot"],
    procedureHint: ["vac", "debridement", "dressing", "graft"],
    chartSignals: ["signed_surgery_note", "labs_near_admission"],
    weight: 1.07,
  },
  {
    clauseRef: "HDFC-VOL-CARDIAC-DEVICE",
    ruleText:
      "Cardiac device authorisations should preserve traceability across planned device family, implant/consumable mapping, and indication note chronology.",
    diagnosisHint: ["arrhythmia", "heart block", "cardiac", "nstemi"],
    procedureHint: ["pacemaker", "device", "stent", "angioplasty"],
    chartSignals: ["signed_cardiology_note", "imaging_recency_15d"],
    weight: 1.1,
  },
];
