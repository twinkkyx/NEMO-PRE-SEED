/**
 * Extra threshold rows keyed to common inpatient diagnoses (ICD-aware).
 * Summaries are aligned with themes on each insurer’s public pages — not verbatim policy text.
 */
import type { PolicyThresholdRow } from "@/lib/insurance-engine/policy-row-types";

const STAR_CLAIMS = "https://www.starhealth.in/claims";
const STAR_CASHLESS = "https://www.starhealth.in/health-insurance/cashless-health-insurance/";
const HDFC_CLAIM_REG = "https://www.hdfcergo.com/claim/register-health-insurance-claim";

export const STAR_EXTENDED_THRESHOLDS: PolicyThresholdRow[] = [
  {
    clauseRef: "SH-PNEU-PACK",
    ruleText:
      "For pneumonia / lower respiratory infection admissions, the packet should show recent labs plus imaging or oxygen-treatment rationale consistent with inpatient severity.",
    icd10PrefixHint: ["J18", "J15", "J13", "J12"],
    diagnosisHint: ["pneumonia", "lower respiratory", "cap ", "community acquired"],
    sourceTitle: "Star Health — claims & cashless (public overview)",
    sourceUrl: STAR_CLAIMS,
    chartSignals: ["id_proof", "insurance_card", "labs_near_admission"],
    weight: 1.2,
  },
  {
    clauseRef: "SH-UTI-SEV",
    ruleText:
      "For severe UTI or pyelonephritis, recent urine studies or renal panel and antibiotic plan should be visible before cashless desk review.",
    icd10PrefixHint: ["N39", "N10", "N11"],
    diagnosisHint: ["pyelonephritis", "uti ", "urinary sepsis", "urosepsis"],
    sourceUrl: STAR_CLAIMS,
    chartSignals: ["labs_near_admission", "id_proof", "insurance_card"],
    weight: 1.1,
  },
  {
    clauseRef: "SH-HF-PACK",
    ruleText:
      "For decompensated heart failure, expect cardiology input, recent labs, and objective congestion work-up in the chart bundle.",
    icd10PrefixHint: ["I50", "I11"],
    diagnosisHint: ["heart failure", "decompensated", "volume overload", "hfref", "hfpef"],
    sourceUrl: STAR_CASHLESS,
    chartSignals: ["signed_cardiology_note", "labs_near_admission", "insurance_card"],
    weight: 1.25,
  },
  {
    clauseRef: "SH-STROKE-IMG",
    ruleText:
      "For acute stroke pathway, brain imaging dated close to presentation is usually expected in the attachment set.",
    icd10PrefixHint: ["I63", "I61", "G45"],
    diagnosisHint: ["stroke", "cva", "tia", "intracerebral"],
    sourceUrl: STAR_CLAIMS,
    chartSignals: ["imaging_recency_15d", "labs_near_admission", "id_proof"],
    weight: 1.3,
  },
  {
    clauseRef: "SH-DKA-LAB",
    ruleText:
      "For diabetic ketoacidosis or severe hyperglycaemia, metabolic labs and treatment timeline should be on file.",
    icd10PrefixHint: ["E11", "E10", "E13"],
    diagnosisHint: ["dka", "ketoacidosis", "hyperglycemic", "hhs"],
    sourceUrl: STAR_CASHLESS,
    chartSignals: ["labs_near_admission", "id_proof", "insurance_card"],
    weight: 1.15,
  },
  {
    clauseRef: "SH-CKD-REN",
    ruleText:
      "For acute kidney injury on CKD, trend creatinine and nephrology or medicine consult notes help the desk see medical necessity.",
    icd10PrefixHint: ["N17", "N18", "N19"],
    diagnosisHint: ["acute kidney", "aki", "ckd", "renal failure"],
    sourceUrl: STAR_CLAIMS,
    chartSignals: ["labs_near_admission", "id_proof"],
    weight: 1.1,
  },
  {
    clauseRef: "SH-CELL-LAB",
    ruleText:
      "For cellulitis / soft-tissue infection, inflammatory markers and antibiotic stewardship notes are usually expected.",
    icd10PrefixHint: ["L03", "L02", "L04", "L08"],
    diagnosisHint: ["cellulitis", "soft tissue infection", "abscess"],
    sourceUrl: STAR_CLAIMS,
    chartSignals: ["labs_near_admission", "id_proof", "insurance_card"],
    weight: 1.05,
  },
  {
    clauseRef: "SH-PANCREATITIS",
    ruleText:
      "For acute pancreatitis, lipase/amylase trend and imaging when used should be in the investigation list.",
    icd10PrefixHint: ["K85"],
    diagnosisHint: ["pancreatitis", "acute pancreat"],
    sourceUrl: STAR_CLAIMS,
    chartSignals: ["labs_near_admission", "imaging_recency_15d"],
    weight: 1.15,
  },
  {
    clauseRef: "SH-MED-CONST",
    ruleText:
      "For medical (non-surgical) admissions such as constipation or functional GI care, identity + insurance card + consultant medical plan are the usual minimum cashless bundle.",
    icd10PrefixHint: ["K59"],
    diagnosisHint: ["constip", "bowel habit", "functional"],
    procedureHint: ["medical management", "observation", "ward care"],
    sourceUrl: STAR_CASHLESS,
    chartSignals: ["id_proof", "insurance_card"],
    weight: 0.9,
  },
  {
    clauseRef: "SH-ASTHMA-EXAC",
    ruleText:
      "For asthma or bronchospasm exacerbation, objective airflow or ABG trend plus escalation documentation supports inpatient necessity.",
    icd10PrefixHint: ["J45", "J46"],
    diagnosisHint: ["asthma", "bronchospasm", "wheeze", "exacerbation"],
    sourceUrl: STAR_CLAIMS,
    chartSignals: ["labs_near_admission", "id_proof", "insurance_card"],
    weight: 1.05,
  },
  {
    clauseRef: "SH-PE-AC",
    ruleText:
      "For pulmonary embolism, imaging confirming clot plus anticoagulation plan and bleeding-risk review are expected in the cashless packet.",
    icd10PrefixHint: ["I26"],
    diagnosisHint: ["pulmonary embol", "pulmonary embolism", "deep vein thrombosis"],
    sourceUrl: STAR_CASHLESS,
    chartSignals: ["imaging_recency_15d", "labs_near_admission", "id_proof", "insurance_card"],
    weight: 1.35,
  },
  {
    clauseRef: "SH-UGIB-PACK",
    ruleText:
      "For variceal or severe upper GI bleeding, haemodynamic resuscitation notes, endoscopy report linkage, and transfusion log strengthen authorisation.",
    icd10PrefixHint: ["I85", "K92"],
    diagnosisHint: ["variceal", "hematemesis", "haematemesis", "melena", "gi bleed"],
    sourceUrl: STAR_CLAIMS,
    chartSignals: ["labs_near_admission", "id_proof", "insurance_card"],
    weight: 1.3,
  },
  {
    clauseRef: "SH-TKA-ELECT",
    ruleText:
      "For elective arthroplasty, conservative trial duration, implant plan, and anaesthesia fitness should align with rider surgical schedules.",
    icd10PrefixHint: ["M17"],
    diagnosisHint: ["knee", "arthroplasty", "tka", "osteoarthritis"],
    procedureHint: ["arthroplasty", "knee replacement", "tka", "surgery"],
    sourceUrl: STAR_CASHLESS,
    chartSignals: [
      "signed_surgery_note",
      "anaesthesia_fitness_doc",
      "id_proof",
      "insurance_card",
      "conservative_weeks_4",
    ],
    weight: 1.25,
  },
  {
    clauseRef: "SH-ONC-FN",
    ruleText:
      "For febrile neutropenia, ANC values, culture data, and regimen justification are usually required for extended antimicrobial authorisation.",
    icd10PrefixHint: ["D70"],
    diagnosisHint: ["neutropenia", "febrile", "oncology", "chemotherapy"],
    sourceUrl: STAR_CLAIMS,
    chartSignals: ["labs_near_admission", "id_proof", "insurance_card"],
    weight: 1.15,
  },
  {
    clauseRef: "SH-ONC-TUMOR-SITE",
    ruleText:
      "For solid-tumor admissions or oncologic surgery, chart documentation should state primary tumor site and current stage, with pathology linkage in the packet.",
    icd10PrefixHint: ["C", "D0", "D3", "D4"],
    diagnosisHint: ["tumor", "tumour", "neoplasm", "oncology", "carcinoma", "sarcoma", "metast"],
    procedureHint: ["biopsy", "resection", "debulking", "oncology surgery", "lymph node dissection"],
    sourceUrl: STAR_CLAIMS,
    chartSignals: ["signed_surgery_note", "imaging_recency_15d", "id_proof", "insurance_card"],
    weight: 1.35,
  },
  {
    clauseRef: "SH-ONC-HISTO",
    ruleText:
      "Tumor pathways should include histopathology/cytology or equivalent tissue diagnosis reference before final authorisation routing.",
    icd10PrefixHint: ["C", "D0", "D3", "D4"],
    diagnosisHint: ["tumor", "tumour", "neoplasm", "histology", "biopsy", "pathology"],
    sourceUrl: STAR_CASHLESS,
    chartSignals: ["labs_near_admission", "id_proof", "insurance_card"],
    weight: 1.3,
  },
];

export const HDFC_EXTENDED_THRESHOLDS: PolicyThresholdRow[] = [
  {
    clauseRef: "HDFC-PNEU-PACK",
    ruleText:
      "For pneumonia admissions, HDFC’s public claim guidance stresses investigation reports and a coherent inpatient story — not symptoms alone.",
    icd10PrefixHint: ["J18", "J15", "J13"],
    diagnosisHint: ["pneumonia", "lower respiratory", "cap "],
    sourceTitle: "HDFC Ergo — register health claim (public)",
    sourceUrl: HDFC_CLAIM_REG,
    chartSignals: ["labs_near_admission", "id_proof", "insurance_card"],
    weight: 1.2,
  },
  {
    clauseRef: "HDFC-SEPSIS-PACK",
    ruleText:
      "For sepsis or severe infection, documentation should tie organ support, cultures, and escalation decisions together for reviewers.",
    icd10PrefixHint: ["A41", "R65", "R57"],
    diagnosisHint: ["sepsis", "septic shock", "sirs"],
    sourceUrl: HDFC_CLAIM_REG,
    chartSignals: ["labs_near_admission", "id_proof", "insurance_card"],
    weight: 1.3,
  },
  {
    clauseRef: "HDFC-DM-ADM",
    ruleText:
      "For diabetes-related admissions, glucose control data and complication-specific notes help map medical necessity.",
    icd10PrefixHint: ["E11", "E10", "E13"],
    diagnosisHint: ["diabetes", "hyperglycemia", "hypoglycemia", "dka"],
    sourceUrl: HDFC_CLAIM_REG,
    chartSignals: ["labs_near_admission", "id_proof"],
    weight: 1.1,
  },
  {
    clauseRef: "HDFC-STROKE-PACK",
    ruleText:
      "Stroke pathway cases should carry neuro-imaging and neurology documentation in line with HDFC’s published claim expectations for investigations.",
    icd10PrefixHint: ["I63", "I61", "G45"],
    diagnosisHint: ["stroke", "cva", "tia"],
    sourceUrl: HDFC_CLAIM_REG,
    chartSignals: ["imaging_recency_15d", "labs_near_admission", "id_proof"],
    weight: 1.25,
  },
  {
    clauseRef: "HDFC-CKD-AKI",
    ruleText:
      "Renal failure admissions need creatinine trends and medicine/nephrology rationale in the chart for schedule alignment.",
    icd10PrefixHint: ["N17", "N18", "N19"],
    diagnosisHint: ["aki", "acute kidney", "ckd", "renal"],
    sourceUrl: HDFC_CLAIM_REG,
    chartSignals: ["labs_near_admission", "id_proof", "insurance_card"],
    weight: 1.1,
  },
  {
    clauseRef: "HDFC-MED-GI",
    ruleText:
      "Medical GI admissions (e.g. constipation, ileus) still require ID, card, and a consultant-led plan with monitoring documentation.",
    icd10PrefixHint: ["K59", "K56", "K92"],
    diagnosisHint: ["constip", "ileus", "obstipation", "bowel"],
    procedureHint: ["medical management", "observation", "ward"],
    sourceUrl: HDFC_CLAIM_REG,
    chartSignals: ["id_proof", "insurance_card"],
    weight: 0.95,
  },
  {
    clauseRef: "HDFC-COPD-EX",
    ruleText:
      "COPD exacerbation with acidosis should show ABG trajectory and escalation (e.g. NIV) documentation for inpatient medical necessity.",
    icd10PrefixHint: ["J44"],
    diagnosisHint: ["copd", "exacerbation", "respiratory failure"],
    sourceUrl: HDFC_CLAIM_REG,
    chartSignals: ["labs_near_admission", "id_proof", "insurance_card"],
    weight: 1.2,
  },
  {
    clauseRef: "HDFC-PE-DVT",
    ruleText:
      "PE with DVT should carry imaging for both diagnoses where applicable and a clear anticoagulation prescription aligned to bleeding risk.",
    icd10PrefixHint: ["I26", "I80"],
    diagnosisHint: ["pulmonary embolism", "deep vein thrombosis", "pulmonary emboli"],
    sourceUrl: HDFC_CLAIM_REG,
    chartSignals: ["imaging_recency_15d", "labs_near_admission", "id_proof", "insurance_card"],
    weight: 1.3,
  },
  {
    clauseRef: "HDFC-ENT-ABS",
    ruleText:
      "Deep neck / peritonsillar space infections often need airway assessment documentation and timing of procedural intervention for cashless review.",
    icd10PrefixHint: ["J36", "J39"],
    diagnosisHint: ["peritonsillar", "quinsy", "abscess", "airway"],
    sourceUrl: HDFC_CLAIM_REG,
    chartSignals: ["signed_surgery_note", "labs_near_admission", "id_proof", "insurance_card"],
    weight: 1.15,
  },
  {
    clauseRef: "HDFC-DENGUE",
    ruleText:
      "Dengue admissions typically need serial haematocrit/platelet monitoring and IV fluid protocol documentation per severity phase.",
    icd10PrefixHint: ["A90"],
    diagnosisHint: ["dengue", "warning phase", "plasma leak"],
    sourceUrl: HDFC_CLAIM_REG,
    chartSignals: ["labs_near_admission", "id_proof", "insurance_card"],
    weight: 1.1,
  },
  {
    clauseRef: "HDFC-DELIRIUM",
    ruleText:
      "Delirium in older adults should link precipitants (infection, electrolytes, meds) and baseline cognitive status for medical necessity.",
    icd10PrefixHint: ["F05"],
    diagnosisHint: ["delirium", "cam-positive", "confusion"],
    sourceUrl: HDFC_CLAIM_REG,
    chartSignals: ["labs_near_admission", "id_proof", "insurance_card"],
    weight: 1.0,
  },
  {
    clauseRef: "HDFC-ONC-TUMOR-SITE",
    ruleText:
      "For tumor-related admission/procedure requests, HDFC-oriented review expects lesion site, stage, and organ-specific spread status to be explicit in the submitted narrative.",
    icd10PrefixHint: ["C", "D0", "D3", "D4"],
    diagnosisHint: ["tumor", "tumour", "neoplasm", "oncology", "carcinoma", "sarcoma", "metast"],
    procedureHint: ["biopsy", "resection", "debulking", "oncology surgery", "lymph node dissection"],
    sourceUrl: HDFC_CLAIM_REG,
    chartSignals: ["signed_surgery_note", "imaging_recency_15d", "id_proof", "insurance_card"],
    weight: 1.35,
  },
  {
    clauseRef: "HDFC-ONC-HISTO",
    ruleText:
      "Tumor pathway packets should reference prior histopathology/cytology findings (or reason pending) that justify the planned intervention timeline.",
    icd10PrefixHint: ["C", "D0", "D3", "D4"],
    diagnosisHint: ["tumor", "tumour", "neoplasm", "histology", "biopsy", "pathology"],
    sourceUrl: HDFC_CLAIM_REG,
    chartSignals: ["labs_near_admission", "id_proof", "insurance_card"],
    weight: 1.3,
  },
];
