import { augmentChartDepth } from "@/lib/mock-ehr/augment-chart-depth";
import { MOCK_EHR_AUTHORING_FIXTURES } from "@/lib/mock-ehr/core-patients";
import { makeGeneratedEhrPatients } from "@/lib/mock-ehr/generated-patients";
import {
  getAllEhrOverridePatients,
  getEhrPatientOverride,
} from "@/lib/mock-data-runtime-overrides";
import type { EhrPatient } from "@/lib/mock-ehr/types";

/** One flat catalog: hand-authored + procedural fixtures, ordered fairly (no “core first”). */
function sortEhrPatientsFair(patients: readonly EhrPatient[]): EhrPatient[] {
  return [...patients].sort((a, b) => {
    const byName = a.name.localeCompare(b.name, "en", { sensitivity: "base" });
    if (byName !== 0) return byName;
    return a.uhid.localeCompare(b.uhid, "en");
  });
}

const rawRecords: EhrPatient[] = sortEhrPatientsFair([
  ...MOCK_EHR_AUTHORING_FIXTURES,
  ...makeGeneratedEhrPatients(),
]);

const rawByUhid = new Map(rawRecords.map((p) => [p.uhid.toUpperCase(), p]));
const rawByMrn = new Map(rawRecords.map((p) => [p.mrn.toUpperCase(), p]));

export function getAllMockEhrPatients(): readonly EhrPatient[] {
  const merged = new Map<string, EhrPatient>();
  for (const p of rawRecords) {
    merged.set(p.uhid.toUpperCase(), p);
  }
  for (const p of getAllEhrOverridePatients()) {
    merged.set(p.uhid.toUpperCase(), p);
  }
  return sortEhrPatientsFair(Array.from(merged.values())).map((p) => augmentChartDepth(p));
}

export function listMockEhrIndex(): { uhid: string; mrn: string; name: string }[] {
  return rawRecords.map((p) => ({ uhid: p.uhid, mrn: p.mrn, name: p.name }));
}

export function getEhrPatient(lookup: string): EhrPatient | null {
  const k = lookup.trim().toUpperCase();
  if (!k) return null;
  const runtime = getEhrPatientOverride(lookup);
  if (runtime) return augmentChartDepth(runtime);
  const base = rawByUhid.get(k) ?? rawByMrn.get(k);
  return base ? augmentChartDepth(base) : null;
}
