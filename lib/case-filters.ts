import type { CaseListRow, CaseStatus } from "@/lib/types";

export type CaseFilterParams = {
  q?: string | null;
  insurer?: string | null;
  status?: string | null;
  doctor?: string | null;
  admissionFrom?: string | null;
  dischargeFrom?: string | null;
};

export function filterCaseRows(rows: CaseListRow[], f: CaseFilterParams): CaseListRow[] {
  const q = (f.q ?? "").trim().toLowerCase();
  const insurer = (f.insurer ?? "").trim().toLowerCase();
  const rawStatus = f.status?.trim();
  const doctor = (f.doctor ?? "").trim().toLowerCase();
  const admissionFrom = f.admissionFrom?.trim() || null;
  const dischargeFrom = f.dischargeFrom?.trim() || null;

  let out = rows;
  if (q) {
    out = out.filter(
      (r) =>
        r.patientName.toLowerCase().includes(q) ||
        r.patientHospitalId.toLowerCase().includes(q) ||
        r.diagnosis.toLowerCase().includes(q),
    );
  }
  if (insurer) {
    out = out.filter((r) => r.insurerName.toLowerCase().includes(insurer));
  }
  if (rawStatus) {
    out = out.filter((r) => r.currentStatus === (rawStatus as CaseStatus));
  }
  if (doctor) {
    out = out.filter((r) => r.doctorName.toLowerCase().includes(doctor));
  }
  if (admissionFrom) {
    out = out.filter((r) => r.admissionDate >= admissionFrom);
  }
  if (dischargeFrom) {
    out = out.filter((r) => r.dischargeDate && r.dischargeDate >= dischargeFrom);
  }
  return out;
}
