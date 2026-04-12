import type { PatientCaseDetail } from "@/lib/types";

const globalForDemo = globalThis as typeof globalThis & {
  __nemoDynamicCases?: PatientCaseDetail[];
};

function dynamicCases(): PatientCaseDetail[] {
  if (!globalForDemo.__nemoDynamicCases) {
    globalForDemo.__nemoDynamicCases = [];
  }
  return globalForDemo.__nemoDynamicCases;
}

/** Demo-only: auto-generated PAs (survives for the life of the dev server process). */
export function pushDynamicCase(c: PatientCaseDetail): void {
  dynamicCases().unshift(c);
}

export function getDynamicCases(): PatientCaseDetail[] {
  return [...dynamicCases()];
}
