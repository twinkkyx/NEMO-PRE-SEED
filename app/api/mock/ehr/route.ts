import { NextResponse } from "next/server";
import { ensurePersistedMockDataHydrated } from "@/lib/mock-data-persisted-bootstrap";
import { persistCurrentRuntimeToDisk } from "@/lib/mock-data-runtime-persist-server";
import {
  clearEhrPatientOverrides,
  listEhrOverrideUhids,
  removeEhrPatientOverride,
  setEhrPatientOverride,
} from "@/lib/mock-data-runtime-overrides";
import { getAllMockEhrPatients, getEhrPatient } from "@/lib/mock-ehr/records";
import { parseEhrPlainChart } from "@/lib/mock-ehr/parse-ehr-plain-chart";
import { parseEhrPatientJson } from "@/lib/mock-ehr/validate-patient-json";
import { getSession } from "@/lib/session";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  ensurePersistedMockDataHydrated();

  const { searchParams } = new URL(request.url);
  const uhid = searchParams.get("uhid")?.trim();
  if (uhid) {
    const p = getEhrPatient(uhid);
    if (!p) {
      return NextResponse.json({ error: "Unknown UHID/MRN" }, { status: 404 });
    }
    return NextResponse.json({ patient: p });
  }

  return NextResponse.json({
    index: getAllMockEhrPatients().map((p) => ({ uhid: p.uhid, mrn: p.mrn, name: p.name })),
    runtimeOverrideUhids: listEhrOverrideUhids(),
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

  const wrapped = body as { patient?: unknown; plainChart?: string };

  if (typeof wrapped.plainChart === "string" && wrapped.plainChart.trim()) {
    const plainParsed = parseEhrPlainChart(wrapped.plainChart);
    if (!plainParsed.ok) {
      return NextResponse.json({ error: plainParsed.error }, { status: 400 });
    }
    setEhrPatientOverride(plainParsed.patient);
    if (persist) {
      persistCurrentRuntimeToDisk();
    }
    return NextResponse.json({
      ok: true,
      uhid: plainParsed.patient.uhid,
      persisted: persist,
      format: "plainChart",
      patient: plainParsed.patient,
    });
  }

  const parsed = parseEhrPatientJson(wrapped?.patient ?? body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  setEhrPatientOverride(parsed.patient);
  if (persist) {
    persistCurrentRuntimeToDisk();
  }
  return NextResponse.json({ ok: true, uhid: parsed.patient.uhid, persisted: persist });
}

export async function DELETE(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("mode");
  if (mode === "all") {
    clearEhrPatientOverrides();
    return NextResponse.json({ ok: true, cleared: "all" });
  }

  const uhid = searchParams.get("uhid")?.trim();
  if (!uhid) {
    return NextResponse.json({ error: "uhid query required (or mode=all)" }, { status: 400 });
  }
  const removed = removeEhrPatientOverride(uhid);
  return NextResponse.json({ ok: true, removed });
}
