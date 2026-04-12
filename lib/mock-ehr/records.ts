import { CORE_EHR_PATIENTS } from "@/lib/mock-ehr/core-patients";
import { makeGeneratedEhrPatients } from "@/lib/mock-ehr/generated-patients";
import {
  getAllEhrOverridePatients,
  getEhrPatientOverride,
} from "@/lib/mock-data-runtime-overrides";
import type { EhrPatient } from "@/lib/mock-ehr/types";

const records: EhrPatient[] = [...CORE_EHR_PATIENTS, ...makeGeneratedEhrPatients()];

const byUhid = new Map(records.map((p) => [p.uhid.toUpperCase(), p]));
const byMrn = new Map(records.map((p) => [p.mrn.toUpperCase(), p]));

export function getAllMockEhrPatients(): readonly EhrPatient[] {
  const merged = new Map<string, EhrPatient>();
  for (const p of records) {
    merged.set(p.uhid.toUpperCase(), p);
  }
  for (const p of getAllEhrOverridePatients()) {
    merged.set(p.uhid.toUpperCase(), p);
  }
  return Array.from(merged.values());
}

export function listMockEhrIndex(): { uhid: string; mrn: string; name: string }[] {
  return records.map((p) => ({ uhid: p.uhid, mrn: p.mrn, name: p.name }));
}

export function getEhrPatient(lookup: string): EhrPatient | null {
  const k = lookup.trim().toUpperCase();
  if (!k) return null;
  const runtime = getEhrPatientOverride(lookup);
  if (runtime) return runtime;
  return byUhid.get(k) ?? byMrn.get(k) ?? null;
}
