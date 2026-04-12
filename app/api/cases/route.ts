import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { listCaseRows } from "@/lib/mock-data";
import { filterCaseRows } from "@/lib/case-filters";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const rows = filterCaseRows(listCaseRows(), {
    q: searchParams.get("q"),
    insurer: searchParams.get("insurer"),
    status: searchParams.get("status"),
    doctor: searchParams.get("doctor"),
    admissionFrom: searchParams.get("admissionFrom"),
    dischargeFrom: searchParams.get("dischargeFrom"),
  });
  return NextResponse.json({ cases: rows });
}
