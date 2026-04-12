import { readPersistedMockFile } from "@/lib/mock-data-persisted-server";
import { applyPersistedSnapshot } from "@/lib/mock-data-runtime-overrides";

let serverDiskHydrated = false;

/** Load data/nemo-mock-persisted.json into runtime maps (Node only, once per process). */
export function ensurePersistedMockDataHydrated(): void {
  if (typeof window !== "undefined") return;
  if (serverDiskHydrated) return;
  serverDiskHydrated = true;
  const snap = readPersistedMockFile();
  if (snap) {
    applyPersistedSnapshot(snap);
  }
}

/** After deleting the persisted file in-process, allow a future hydration pass if the file reappears. */
export function resetPersistedHydrationFlag(): void {
  serverDiskHydrated = false;
}
