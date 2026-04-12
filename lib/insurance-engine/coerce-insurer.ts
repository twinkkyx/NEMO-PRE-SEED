import type { InsurerKey } from "@/lib/insurance-engine/types";

const KEYS: InsurerKey[] = ["Star Health", "HDFC Ergo", "New India", "United India", "Bajaj Allianz"];

export function coerceInsurerKey(raw: string): InsurerKey {
  const t = raw.trim();
  for (const k of KEYS) {
    if (k === t || k.toLowerCase() === t.toLowerCase()) return k;
  }
  return "Star Health";
}
