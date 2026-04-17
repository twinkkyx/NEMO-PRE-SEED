#!/usr/bin/env node
/**
 * CLI audit for mock EHR JSON: structural plausibility + anthropometric clamps * aligned with lib/mock-ehr/patient-anthropometrics.ts and validate-patient-json age checks.
 * Usage: node scripts/audit-mock-ehr-json.mjs [path...]
 * Default: data/nemo-mock-persisted.json
 */
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

function hashUhid(uhid) {
  let h = 2166136261;
  for (let i = 0; i < uhid.length; i++) {
    h ^= uhid.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function defaultHeightWeightForAge(age, h) {
  if (age <= 2) return { heightCm: 78 + (h % 18), weightKg: 9 + (h % 5) };
  if (age <= 5) return { heightCm: 95 + (h % 18), weightKg: 13 + (h % 8) };
  if (age <= 8) return { heightCm: 115 + (h % 18), weightKg: 20 + (h % 12) };
  if (age <= 12) return { heightCm: 132 + (h % 20), weightKg: 30 + (h % 18) };
  if (age <= 17) return { heightCm: 150 + (h % 24), weightKg: 42 + (h % 24) };
  if (age >= 70) return { heightCm: 150 + (h % 22), weightKg: 50 + (h % 30) };
  return { heightCm: 155 + (h % 31), weightKg: 52 + (h % 43) };
}

function clampAnthropometricsForAge(age, heightCm, weightKg) {
  let minH = 75;
  let maxH = 205;
  let minW = 8;
  let maxW = 180;
  if (age <= 5) {
    minH = 75;
    maxH = 125;
    minW = 8;
    maxW = 28;
  } else if (age <= 8) {
    minH = 105;
    maxH = 145;
    minW = 16;
    maxW = 45;
  } else if (age <= 12) {
    minH = 120;
    maxH = 170;
    minW = 24;
    maxW = 70;
  } else if (age <= 17) {
    minH = 140;
    maxH = 195;
    minW = 35;
    maxW = 100;
  }
  return {
    heightCm: Math.max(minH, Math.min(maxH, Math.round(heightCm))),
    weightKg: Math.max(minW, Math.min(maxW, Math.round(weightKg))),
  };
}

function auditPatientAnthropometrics(p) {
  const issues = [];
  const h = hashUhid(p.uhid);
  const d = defaultHeightWeightForAge(p.age, h);
  if (p.heightCm != null && Number.isFinite(p.heightCm)) {
    const { heightCm } = clampAnthropometricsForAge(p.age, p.heightCm, p.weightKg ?? d.weightKg);
    if (Math.round(p.heightCm) !== heightCm) {
      issues.push(`heightCm ${p.heightCm} → normalized to ${heightCm} for age ${p.age}`);
    }
  }
  if (p.weightKg != null && Number.isFinite(p.weightKg)) {
    const { weightKg } = clampAnthropometricsForAge(p.age, p.heightCm ?? d.heightCm, p.weightKg);
    if (Math.round(p.weightKg) !== weightKg) {
      issues.push(`weightKg ${p.weightKg} → normalized to ${weightKg} for age ${p.age}`);
    }
  }
  return issues.length ? { uhid: p.uhid, name: p.name, age: p.age, issues } : null;
}

function validateAgeBandPlausibility(p) {
  const issues = [];
  const age = p.age;
  const height = typeof p.heightCm === "number" ? p.heightCm : null;
  const weight = typeof p.weightKg === "number" ? p.weightKg : null;
  if (typeof age !== "number" || !Number.isFinite(age)) {
    issues.push("age missing or not a finite number");
    return issues;
  }
  if (height != null) {
    if (height < 50 || height > 230) issues.push(`heightCm ${height} outside 50–230 (raw sanity)`);
  }
  if (weight != null) {
    if (weight < 2 || weight > 300) issues.push(`weightKg ${weight} outside 2–300 (raw sanity)`);
  }
  if (age <= 8 && weight != null && weight > 45) {
    issues.push(`weightKg ${weight} not plausible for age ${age} (mock dataset rule)`);
  }
  if (age <= 8 && height != null && height > 150) {
    issues.push(`heightCm ${height} not plausible for age ${age} (mock dataset rule)`);
  }
  if (age <= 5 && weight != null && weight > 30) {
    issues.push(`weightKg ${weight} not plausible for age ${age} (mock dataset rule)`);
  }
  return issues;
}

function extractPatients(raw) {
  if (Array.isArray(raw)) return raw;
  if (raw && typeof raw === "object" && Array.isArray(raw.ehrPatients)) return raw.ehrPatients;
  if (raw && typeof raw === "object" && raw.uhid) return [raw];
  return [];
}

function auditFile(filePath) {
  const abs = resolve(filePath);
  if (!existsSync(abs)) {
    console.error(`Missing file: ${abs}`);
    return { file: abs, errors: 1, findings: [{ kind: "io", message: "file not found" }] };
  }
  let raw;
  try {
    raw = JSON.parse(readFileSync(abs, "utf8"));
  } catch (e) {
    console.error(`${abs}: ${e.message}`);
    return { file: abs, errors: 1, findings: [{ kind: "parse", message: String(e.message) }] };
  }
  const patients = extractPatients(raw);
  const findings = [];
  let errors = 0;
  for (let i = 0; i < patients.length; i++) {
    const p = patients[i];
    if (!p || typeof p !== "object") {
      findings.push({ kind: "row", index: i, message: "not an object" });
      errors++;
      continue;
    }
    const uhid = typeof p.uhid === "string" ? p.uhid : `(row ${i})`;
    const name = typeof p.name === "string" ? p.name : "?";
    const age = p.age;
    const band = validateAgeBandPlausibility({ age, heightCm: p.heightCm, weightKg: p.weightKg });
    for (const msg of band) {
      findings.push({ kind: "plausibility", uhid, name, age, message: msg });
      errors++;
    }
    let anth = null;
    if (typeof age === "number" && Number.isFinite(age)) {
      anth = auditPatientAnthropometrics({
        uhid,
        name,
        age,
        heightCm: p.heightCm,
        weightKg: p.weightKg,
      });
    }
    if (anth) {
      for (const msg of anth.issues) {
        findings.push({ kind: "clamp", uhid: anth.uhid, name: anth.name, age: anth.age, message: msg });
        errors++;
      }
    }
  }
  return { file: abs, patientCount: patients.length, errors, findings };
}

const paths = process.argv.slice(2).length ? process.argv.slice(2) : ["data/nemo-mock-persisted.json"];
let totalErrors = 0;
for (const p of paths) {
  const r = auditFile(p);
  console.log(`\n${r.file}`);
  console.log(`  patients: ${r.patientCount ?? "—"}`);
  if (r.findings?.length) {
    for (const f of r.findings) {
      if (f.kind === "clamp" || f.kind === "plausibility") {
        console.log(`  [${f.kind}] ${f.uhid} ${f.name} (age ${f.age}): ${f.message}`);
      } else {
        console.log(`  [${f.kind}] ${f.message ?? JSON.stringify(f)}`);
      }
    }
  } else {
    console.log("  OK — no anthropometric / age-band issues");
  }
  console.log(`  exit tally: ${r.errors} issue(s)`);
  totalErrors += r.errors;
}
process.exit(totalErrors > 0 ? 1 : 0);
