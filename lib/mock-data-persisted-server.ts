/**
 * File-backed mock data (Node only). Path: data/nemo-mock-persisted.json
 * Used for permanent edits from the Mock data studio.
 */
import fs from "node:fs";
import path from "node:path";
import bundledPersisted from "@/data/nemo-mock-persisted.json";
import {
  MOCK_PERSISTED_FILENAME,
  type PersistedSnapshotV1,
} from "@/lib/mock-data-persisted-types";
import type { EhrPatient } from "@/lib/mock-ehr/types";

export { MOCK_PERSISTED_FILENAME, type PersistedSnapshotV1 } from "@/lib/mock-data-persisted-types";

function parseSnapshot(raw: unknown): PersistedSnapshotV1 | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  if (o.version !== 1) return null;
  if (!Array.isArray(o.ehrPatients)) return null;
  if (!o.policyBanks || typeof o.policyBanks !== "object") return null;
  return {
    version: 1,
    ehrPatients: o.ehrPatients as EhrPatient[],
    policyBanks: o.policyBanks as Record<string, unknown>,
  };
}

export function persistedMockFilePath(): string {
  return path.join(process.cwd(), "data", MOCK_PERSISTED_FILENAME);
}

export function readPersistedMockFile(): PersistedSnapshotV1 | null {
  const file = persistedMockFilePath();
  try {
    if (fs.existsSync(file)) {
      const raw = JSON.parse(fs.readFileSync(file, "utf8")) as unknown;
      const parsed = parseSnapshot(raw);
      if (parsed) return parsed;
    }
  } catch {
    /* fall through to bundled default */
  }
  /** On Vercel/serverless the `data/` file may not sit on disk next to the handler; ship a build-time copy. */
  return parseSnapshot(bundledPersisted as unknown);
}

export function writePersistedMockFile(snapshot: PersistedSnapshotV1): void {
  const file = persistedMockFilePath();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(snapshot, null, 2)}\n`, "utf8");
}

export function deletePersistedMockFile(): boolean {
  const file = persistedMockFilePath();
  try {
    if (!fs.existsSync(file)) return false;
    fs.unlinkSync(file);
    return true;
  } catch {
    return false;
  }
}
