/**
 * In-memory overrides for mock EHR and insurer policy banks.
 * Hydrated from data/nemo-mock-persisted.json on the server (see instrumentation) and via /api/mock/persisted-bootstrap on the client.
 */
import { parsePolicyBankJson } from "@/lib/insurance-engine/validate-policy-bank-json";
import type { PersistedSnapshotV1 } from "@/lib/mock-data-persisted-types";
import type { PrototypeInsurer } from "@/lib/mock-ehr/merge-pa-form";
import { parseEhrPatientJson } from "@/lib/mock-ehr/validate-patient-json";
import type { EhrPatient } from "@/lib/mock-ehr/types";

const ehrByUhid = new Map<string, EhrPatient>();
/** Raw JSON-shaped policy bank; validated in getPolicyBank before use. */
const policyBankByInsurer = new Map<string, unknown>();

function clonePatient(p: EhrPatient): EhrPatient {
  return structuredClone(p);
}

export function setEhrPatientOverride(patient: EhrPatient): void {
  ehrByUhid.set(patient.uhid.trim().toUpperCase(), clonePatient(patient));
}

export function removeEhrPatientOverride(lookup: string): boolean {
  const k = lookup.trim().toUpperCase();
  const entry = [...ehrByUhid.entries()].find(
    ([, p]) => p.uhid.toUpperCase() === k || p.mrn.toUpperCase() === k,
  );
  if (!entry) return false;
  ehrByUhid.delete(entry[0]);
  return true;
}

export function clearEhrPatientOverrides(): void {
  ehrByUhid.clear();
}

export function clearAllRuntimeOverrides(): void {
  ehrByUhid.clear();
  policyBankByInsurer.clear();
}

/** Returns a clone so callers cannot mutate the store. */
export function getEhrPatientOverride(lookup: string): EhrPatient | null {
  const k = lookup.trim().toUpperCase();
  if (!k) return null;
  for (const p of ehrByUhid.values()) {
    if (p.uhid.toUpperCase() === k || p.mrn.toUpperCase() === k) {
      return clonePatient(p);
    }
  }
  return null;
}

export function listEhrOverrideUhids(): string[] {
  return [...ehrByUhid.keys()];
}

export function getAllEhrOverridePatients(): EhrPatient[] {
  return [...ehrByUhid.values()].map((p) => clonePatient(p));
}

export function setPolicyBankOverride(insurerKey: string, bank: unknown): void {
  policyBankByInsurer.set(insurerKey.trim(), bank);
}

export function removePolicyBankOverride(insurerKey: string): boolean {
  return policyBankByInsurer.delete(insurerKey.trim());
}

export function clearPolicyBankOverrides(): void {
  policyBankByInsurer.clear();
}

export function getPolicyBankOverrideRaw(insurerKey: string): unknown | undefined {
  return policyBankByInsurer.get(insurerKey.trim());
}

/** Replace all runtime overrides with the contents of a persisted file (used on server boot and client bootstrap). */
export function applyPersistedSnapshot(snap: PersistedSnapshotV1): void {
  ehrByUhid.clear();
  policyBankByInsurer.clear();
  for (const raw of snap.ehrPatients) {
    const parsed = parseEhrPatientJson(raw);
    if (!parsed.ok) continue;
    ehrByUhid.set(parsed.patient.uhid.trim().toUpperCase(), clonePatient(parsed.patient));
  }
  for (const [k, v] of Object.entries(snap.policyBanks ?? {})) {
    if (v == null || typeof v !== "object") continue;
    const ins = (k === "HDFC Ergo" || k === "Star Health" ? k : null) as PrototypeInsurer | null;
    if (!ins) continue;
    const parsed = parsePolicyBankJson(v, ins);
    if (!parsed.ok) continue;
    policyBankByInsurer.set(ins, parsed.bank);
  }
}

export function buildPersistedSnapshot(): PersistedSnapshotV1 {
  return {
    version: 1,
    ehrPatients: [...ehrByUhid.values()].map((p) => clonePatient(p)),
    policyBanks: Object.fromEntries([...policyBankByInsurer.entries()]),
  };
}
