import { NextResponse } from "next/server";
import { deletePersistedMockFile } from "@/lib/mock-data-persisted-server";
import { resetPersistedHydrationFlag } from "@/lib/mock-data-persisted-bootstrap";
import { applyPersistedSnapshot, clearAllRuntimeOverrides } from "@/lib/mock-data-runtime-overrides";
import { getSession } from "@/lib/session";

/** Remove data/nemo-mock-persisted.json and clear all in-memory overrides (repo fixtures apply again). */
export async function DELETE() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  deletePersistedMockFile();
  clearAllRuntimeOverrides();
  applyPersistedSnapshot({ version: 1, ehrPatients: [], policyBanks: {} });
  resetPersistedHydrationFlag();
  return NextResponse.json({ ok: true });
}
