import type { EhrPatient } from "@/lib/mock-ehr/types";

export const MOCK_PERSISTED_FILENAME = "nemo-mock-persisted.json";

/** On-disk shape for `data/nemo-mock-persisted.json` (safe to import from client code). */
export type PersistedSnapshotV1 = {
  version: 1;
  ehrPatients: EhrPatient[];
  policyBanks: Record<string, unknown>;
};
