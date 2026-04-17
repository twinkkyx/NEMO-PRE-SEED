/**
 * Age-aware height/weight defaults and clamps for mock EHR fixtures.
 * Single source of truth for augmentChartDepth, audits, and validation alignment.
 */
export function hashUhid(uhid: string): number {
  let h = 2166136261;
  for (let i = 0; i < uhid.length; i++) {
    h ^= uhid.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/** Broad realistic demo ranges by age band (not clinical growth charts — prototype plausibility only). */
export function defaultHeightWeightForAge(age: number, h: number): { heightCm: number; weightKg: number } {
  if (age <= 2) {
    return { heightCm: 78 + (h % 18), weightKg: 9 + (h % 5) };
  }
  if (age <= 5) {
    return { heightCm: 95 + (h % 18), weightKg: 13 + (h % 8) };
  }
  if (age <= 8) {
    return { heightCm: 115 + (h % 18), weightKg: 20 + (h % 12) };
  }
  if (age <= 12) {
    return { heightCm: 132 + (h % 20), weightKg: 30 + (h % 18) };
  }
  if (age <= 17) {
    return { heightCm: 150 + (h % 24), weightKg: 42 + (h % 24) };
  }
  if (age >= 70) {
    return { heightCm: 150 + (h % 22), weightKg: 50 + (h % 30) };
  }
  return { heightCm: 155 + (h % 31), weightKg: 52 + (h % 43) };
}

export function clampAnthropometricsForAge(
  age: number,
  heightCm: number,
  weightKg: number,
): { heightCm: number; weightKg: number } {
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

export function resolveAnthropometricsForPatient(input: {
  age: number;
  uhid: string;
  heightCm?: number;
  weightKg?: number;
}): { heightCm: number; weightKg: number } {
  const h = hashUhid(input.uhid);
  const defaults = defaultHeightWeightForAge(input.age, h);
  return clampAnthropometricsForAge(input.age, input.heightCm ?? defaults.heightCm, input.weightKg ?? defaults.weightKg);
}

export type AnthropometricAuditIssue = { uhid: string; name: string; age: number; issues: string[] };

/** Flags explicit height/weight on a record that would be clamped at runtime. */
export function auditPatientAnthropometrics(p: {
  uhid: string;
  name: string;
  age: number;
  heightCm?: number;
  weightKg?: number;
}): AnthropometricAuditIssue | null {
  const issues: string[] = [];
  const h = hashUhid(p.uhid);
  const d = defaultHeightWeightForAge(p.age, h);
  if (p.heightCm != null) {
    const { heightCm } = clampAnthropometricsForAge(p.age, p.heightCm, p.weightKg ?? d.weightKg);
    if (Math.round(p.heightCm) !== heightCm) {
      issues.push(`heightCm ${p.heightCm} → normalized to ${heightCm} for age ${p.age}`);
    }
  }
  if (p.weightKg != null) {
    const { weightKg } = clampAnthropometricsForAge(p.age, p.heightCm ?? d.heightCm, p.weightKg);
    if (Math.round(p.weightKg) !== weightKg) {
      issues.push(`weightKg ${p.weightKg} → normalized to ${weightKg} for age ${p.age}`);
    }
  }
  return issues.length ? { uhid: p.uhid, name: p.name, age: p.age, issues } : null;
}
