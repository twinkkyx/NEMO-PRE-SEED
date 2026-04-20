/** Client-side PA rows shown on `/dashboard` (localStorage `nemoCases`). */

export type NemoCaseListStatus =
  | "Awaiting response"
  | "Approved"
  | "Query raised"
  | "Rejected"
  | "Ready for physician sign-off"
  | "Forwarded to insurer";

export type NemoCaseListRow = {
  id: string;
  patient: string;
  diagnosis: string;
  insurer: string;
  ref: string;
  submittedAt: string;
  status: NemoCaseListStatus;
  /** From chart `attendingPhysician` when forwarding desk routes for sign-off */
  treatingPhysicianName?: string;
};

const STORAGE_KEY = "nemoCases";

export function normalizePhysicianName(s: string): string {
  return s
    .replace(/^dr\.\s*/i, "")
    .trim()
    .toLowerCase();
}

export function treatingPhysicianMatchesViewer(viewerName: string, attendingOnCase: string | undefined): boolean {
  if (!attendingOnCase?.trim()) return true;
  const v = normalizePhysicianName(viewerName);
  const a = normalizePhysicianName(attendingOnCase);
  if (v === a) return true;
  const vLast = v.split(/\s+/).pop() ?? v;
  const aLast = a.split(/\s+/).pop() ?? a;
  return vLast === aLast || a.includes(vLast) || v.includes(aLast);
}

export function caseVisibleToPhysician(viewerName: string, row: NemoCaseListRow): boolean {
  if (row.status !== "Ready for physician sign-off") return false;
  return treatingPhysicianMatchesViewer(viewerName, row.treatingPhysicianName);
}

export function loadNemoCaseRows(): NemoCaseListRow[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed as NemoCaseListRow[];
  } catch {
    return [];
  }
}

export function saveNemoCaseRows(rows: NemoCaseListRow[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
}
