/**
 * Server-only: writes the in-memory mock override maps to disk.
 * Kept separate from `mock-data-runtime-overrides` so client bundles that import
 * overrides (via policy-databank) never pull `node:fs`.
 */
import { writePersistedMockFile } from "@/lib/mock-data-persisted-server";
import { buildPersistedSnapshot } from "@/lib/mock-data-runtime-overrides";

export function persistCurrentRuntimeToDisk(): void {
  if (typeof window !== "undefined") {
    throw new Error("persistCurrentRuntimeToDisk is server-only");
  }
  /** Vercel serverless filesystem is not writable for repo paths; in-memory overrides still work per request. */
  if (process.env.VERCEL === "1") {
    return;
  }
  try {
    writePersistedMockFile(buildPersistedSnapshot());
  } catch (e) {
    console.warn("[nemo] Mock disk persist skipped:", e);
  }
}
