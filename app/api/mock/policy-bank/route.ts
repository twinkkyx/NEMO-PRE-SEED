import { NextResponse } from "next/server";
import { ensurePersistedMockDataHydrated } from "@/lib/mock-data-persisted-bootstrap";
import { persistCurrentRuntimeToDisk } from "@/lib/mock-data-runtime-persist-server";
import {
  clearPolicyBankOverrides,
  getPolicyBankOverrideRaw,
  removePolicyBankOverride,
  setPolicyBankOverride,
} from "@/lib/mock-data-runtime-overrides";
import type { PrototypeInsurer } from "@/lib/mock-ehr/merge-pa-form";
import {
  HDFC_ERGO_POLICY_BANK,
  getPolicyBank,
  STAR_HEALTH_POLICY_BANK,
} from "@/lib/insurance-engine/policy-databank";
import { parsePolicyBankJson } from "@/lib/insurance-engine/validate-policy-bank-json";
import { getSession } from "@/lib/session";

function coerceInsurer(raw: string | null): PrototypeInsurer | null {
  if (!raw) return null;
  const t = raw.trim();
  const low = t.toLowerCase();
  if (low.includes("hdfc")) return "HDFC Ergo";
  if (t === "Star Health" || low === "star health") return "Star Health";
  return null;
}

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  ensurePersistedMockDataHydrated();

  const { searchParams } = new URL(request.url);
  const ins = coerceInsurer(searchParams.get("insurer"));
  if (!ins) {
    return NextResponse.json(
      { error: 'Query insurer must be "Star Health" or "HDFC Ergo"' },
      { status: 400 },
    );
  }

  const baseline = ins === "HDFC Ergo" ? HDFC_ERGO_POLICY_BANK : STAR_HEALTH_POLICY_BANK;
  const overrideRaw = getPolicyBankOverrideRaw(ins);
  return NextResponse.json({
    insurer: ins,
    baseline,
    overrideRaw: overrideRaw ?? null,
    active: getPolicyBank(ins),
  });
}

export async function PUT(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  ensurePersistedMockDataHydrated();

  const persist = new URL(request.url).searchParams.get("persist") === "1";

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const o = body as { insurer?: string; bank?: unknown };
  const ins = coerceInsurer(o.insurer ?? null);
  if (!ins) {
    return NextResponse.json({ error: 'Field insurer must be "Star Health" or "HDFC Ergo"' }, { status: 400 });
  }

  const parsed = parsePolicyBankJson(o.bank, ins);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  setPolicyBankOverride(ins, parsed.bank);
  if (persist) {
    persistCurrentRuntimeToDisk();
  }
  return NextResponse.json({ ok: true, insurer: ins, persisted: persist });
}

export async function DELETE(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("mode");
  if (mode === "all") {
    clearPolicyBankOverrides();
    return NextResponse.json({ ok: true, cleared: "all" });
  }

  const ins = coerceInsurer(searchParams.get("insurer"));
  if (!ins) {
    return NextResponse.json({ error: "insurer query required (or mode=all)" }, { status: 400 });
  }
  removePolicyBankOverride(ins);
  return NextResponse.json({ ok: true, removed: ins });
}
