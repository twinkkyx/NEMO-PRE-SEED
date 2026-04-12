"use client";

import { useEffect, useRef } from "react";
import type { PersistedSnapshotV1 } from "@/lib/mock-data-persisted-types";
import { applyPersistedSnapshot } from "@/lib/mock-data-runtime-overrides";

/**
 * Loads data/nemo-mock-persisted.json into the browser runtime maps so client-side
 * getEhrPatient / getPolicyBank match the server after a permanent save or git pull.
 */
export function MockPersistBootstrap() {
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    void (async () => {
      try {
        const res = await fetch("/api/mock/persisted-bootstrap", { credentials: "include" });
        if (!res.ok) return;
        const snap = (await res.json()) as PersistedSnapshotV1;
        if (snap?.version === 1) {
          applyPersistedSnapshot(snap);
        }
      } catch {
        /* ignore */
      }
    })();
  }, []);

  return null;
}
