import { NextResponse } from "next/server";
import { ensurePersistedMockDataHydrated } from "@/lib/mock-data-persisted-bootstrap";
import { readPersistedMockFile } from "@/lib/mock-data-persisted-server";
import { getSession } from "@/lib/session";

const empty = { version: 1 as const, ehrPatients: [], policyBanks: {} as Record<string, unknown> };

/** Returns the on-disk snapshot so the browser can hydrate the same runtime maps as the server. */
export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  ensurePersistedMockDataHydrated();

  const snap = readPersistedMockFile();
  return NextResponse.json(snap ?? empty);
}
