"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  EHR_PLAIN_CHART_TEMPLATE,
  ehrPatientToPlainChart,
  parseEhrPlainChart,
} from "@/lib/mock-ehr/parse-ehr-plain-chart";
import type { EhrPatient } from "@/lib/mock-ehr/types";
import { MOCK_PERSISTED_FILENAME, type PersistedSnapshotV1 } from "@/lib/mock-data-persisted-types";
import { applyPersistedSnapshot } from "@/lib/mock-data-runtime-overrides";

type EhrIndexRow = { uhid: string; mrn: string; name: string };

export default function MockDataStudioPage() {
  const [tab, setTab] = useState<"ehr" | "policy">("ehr");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [ehrIndex, setEhrIndex] = useState<EhrIndexRow[]>([]);
  const [overrideUhids, setOverrideUhids] = useState<string[]>([]);
  const [selectedUhid, setSelectedUhid] = useState("");
  const [ehrEditorMode, setEhrEditorMode] = useState<"plain" | "json">("plain");
  const [ehrPlain, setEhrPlain] = useState(EHR_PLAIN_CHART_TEMPLATE);
  const [ehrJson, setEhrJson] = useState("");

  const [policyInsurer, setPolicyInsurer] = useState<"Star Health" | "HDFC Ergo">("Star Health");
  const [policyJson, setPolicyJson] = useState("");

  const updateEhrJson = (updater: (patient: EhrPatient) => EhrPatient, successMessage: string) => {
    setError(null);
    setMessage(null);
    if (!ehrJson.trim()) {
      setError("Load a patient first, then apply quick edits.");
      return;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(ehrJson);
    } catch {
      setError("EHR JSON is not valid.");
      return;
    }
    const base = parsed as EhrPatient;
    const next = updater(base);
    setEhrJson(JSON.stringify(next, null, 2));
    setMessage(successMessage);
  };

  const hydrateClientFromDisk = useCallback(async () => {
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
  }, []);

  const loadEhrIndex = useCallback(async () => {
    setError(null);
    const res = await fetch("/api/mock/ehr", { credentials: "include" });
    if (res.status === 401) {
      setError("Sign in first (NeMo login), then return here.");
      return;
    }
    const data = (await res.json()) as {
      index?: EhrIndexRow[];
      runtimeOverrideUhids?: string[];
      error?: string;
    };
    if (!res.ok) {
      setError(data.error ?? "Failed to load EHR list");
      return;
    }
    setEhrIndex(data.index ?? []);
    setOverrideUhids(data.runtimeOverrideUhids ?? []);
  }, []);

  const loadEhrPatient = async (uhid: string) => {
    setError(null);
    setMessage(null);
    const res = await fetch(`/api/mock/ehr?uhid=${encodeURIComponent(uhid)}`, { credentials: "include" });
    if (!res.ok) {
      const d = (await res.json()) as { error?: string };
      setError(d.error ?? "Load failed");
      return;
    }
    const data = (await res.json()) as { patient: EhrPatient };
    setEhrJson(JSON.stringify(data.patient, null, 2));
    setEhrPlain(ehrPatientToPlainChart(data.patient));
    setSelectedUhid(uhid);
  };

  const plainPreviewToJson = () => {
    setError(null);
    setMessage(null);
    const parsed = parseEhrPlainChart(ehrPlain);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    setEhrJson(JSON.stringify(parsed.patient, null, 2));
    setMessage("Plain chart parsed — JSON tab updated (not saved yet).");
    setEhrEditorMode("json");
  };

  const saveEhr = async (persist: boolean) => {
    setError(null);
    setMessage(null);
    const q = persist ? "?persist=1" : "";
    let res: Response;
    if (ehrEditorMode === "plain") {
      res = await fetch(`/api/mock/ehr${q}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plainChart: ehrPlain }),
      });
    } else {
      let parsed: unknown;
      try {
        parsed = JSON.parse(ehrJson);
      } catch {
        setError("EHR JSON is not valid.");
        return;
      }
      res = await fetch(`/api/mock/ehr${q}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patient: parsed }),
      });
    }
    const data = (await res.json()) as {
      error?: string;
      uhid?: string;
      persisted?: boolean;
      patient?: EhrPatient;
      format?: string;
    };
    if (!res.ok) {
      setError(data.error ?? "Save failed");
      return;
    }
    if (data.patient) {
      setEhrJson(JSON.stringify(data.patient, null, 2));
      setEhrPlain(ehrPatientToPlainChart(data.patient));
    }
    if (persist) {
      await hydrateClientFromDisk();
      setMessage(
        `Saved EHR override for ${data.uhid ?? "patient"} to data/${MOCK_PERSISTED_FILENAME} (all current EHR + policy overrides on disk).`,
      );
    } else {
      setMessage(`Saved runtime EHR override for ${data.uhid ?? "patient"} (in memory until dev server stops).`);
    }
    await loadEhrIndex();
  };

  const clearEhrOverrides = async () => {
    if (!window.confirm("Remove all runtime EHR overrides?")) return;
    const res = await fetch("/api/mock/ehr?mode=all", { method: "DELETE", credentials: "include" });
    if (!res.ok) {
      setError("Clear failed");
      return;
    }
    setMessage("All EHR runtime overrides cleared.");
    setEhrJson("");
    setEhrPlain(EHR_PLAIN_CHART_TEMPLATE);
    setSelectedUhid("");
    await loadEhrIndex();
  };

  const loadPolicy = useCallback(async (ins: "Star Health" | "HDFC Ergo") => {
    setError(null);
    setMessage(null);
    const res = await fetch(`/api/mock/policy-bank?insurer=${encodeURIComponent(ins)}`, { credentials: "include" });
    if (res.status === 401) {
      setError("Sign in first (NeMo login), then return here.");
      return;
    }
    const data = (await res.json()) as { active?: unknown; error?: string };
    if (!res.ok) {
      setError(data.error ?? "Load failed");
      return;
    }
    setPolicyJson(JSON.stringify(data.active, null, 2));
    setPolicyInsurer(ins);
  }, []);

  const savePolicy = async (persist: boolean) => {
    setError(null);
    setMessage(null);
    let parsed: unknown;
    try {
      parsed = JSON.parse(policyJson);
    } catch {
      setError("Policy JSON is not valid.");
      return;
    }
    const q = persist ? "?persist=1" : "";
    const res = await fetch(`/api/mock/policy-bank${q}`, {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ insurer: policyInsurer, bank: parsed }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setError(data.error ?? "Save failed");
      return;
    }
    if (persist) {
      await hydrateClientFromDisk();
      setMessage(
        `Saved policy bank for ${policyInsurer} to data/${MOCK_PERSISTED_FILENAME} (all current EHR + policy overrides on disk).`,
      );
    } else {
      setMessage(`Saved runtime policy bank for ${policyInsurer} (in memory until dev server stops).`);
    }
  };

  const removePersistedFile = async () => {
    if (!window.confirm("Delete data/nemo-mock-persisted.json and clear all overrides? Repo fixtures apply again.")) {
      return;
    }
    setError(null);
    setMessage(null);
    const res = await fetch("/api/mock/persisted", { method: "DELETE", credentials: "include" });
    if (!res.ok) {
      setError("Could not remove persisted file.");
      return;
    }
    await hydrateClientFromDisk();
    setMessage("Persisted file removed; runtime cleared. Refresh other tabs if they still show old charts.");
    await loadEhrIndex();
    await loadPolicy(policyInsurer);
  };

  const clearPolicyOverrides = async () => {
    if (!window.confirm("Remove all runtime policy bank overrides?")) return;
    const res = await fetch("/api/mock/policy-bank?mode=all", { method: "DELETE", credentials: "include" });
    if (!res.ok) {
      setError("Clear failed");
      return;
    }
    setMessage("All policy runtime overrides cleared.");
    await loadPolicy(policyInsurer);
  };

  useEffect(() => {
    queueMicrotask(() => {
      void loadEhrIndex();
    });
  }, [loadEhrIndex]);

  useEffect(() => {
    if (tab !== "policy") return;
    queueMicrotask(() => {
      void loadPolicy(policyInsurer);
    });
  }, [tab, policyInsurer, loadPolicy]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Mock data studio</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
          Edit embedded <strong className="font-medium text-slate-800">EHR patients</strong> as{" "}
          <strong className="font-medium text-slate-800">plain English</strong> (name, age, insurer, clinical notes) or full
          JSON, and edit <strong className="font-medium text-slate-800">insurer policy banks</strong> as JSON.{" "}
          <strong className="font-medium text-slate-800">Save runtime override</strong> keeps changes in this server process
          only (typical dev: until you stop <code className="rounded bg-slate-100 px-1 text-xs">next dev</code>).{" "}
          <strong className="font-medium text-slate-800">Save permanently</strong> writes the full snapshot of every EHR and
          policy override to{" "}
          <code className="rounded bg-slate-100 px-1 text-xs">
            data/{MOCK_PERSISTED_FILENAME}
          </code>{" "}
          so restarts and git commits keep your edits. That file is not a database; it is JSON on disk for the prototype.
        </p>
        <p className="mt-2 text-xs text-slate-500">
          Repo sources (for diffing): <code className="rounded bg-slate-100 px-1">lib/mock-ehr/core-patients.ts</code> (authoring
          fixtures), <code className="rounded bg-slate-100 px-1">lib/mock-ehr/generated-patients.ts</code> (template-driven
          fixtures),{" "}
          <code className="rounded bg-slate-100 px-1">lib/insurance-engine/policy-databank.ts</code>
        </p>
        <p className="mt-2">
          <button
            type="button"
            onClick={() => void removePersistedFile()}
            className="rounded-md border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-900 hover:bg-rose-100"
          >
            Remove persisted file &amp; clear overrides
          </button>
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setTab("ehr")}
          className={`rounded-md px-3 py-1.5 text-sm font-medium ${
            tab === "ehr" ? "bg-violet-700 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          Patient EHR
        </button>
        <button
          type="button"
          onClick={() => setTab("policy")}
          className={`rounded-md px-3 py-1.5 text-sm font-medium ${
            tab === "policy" ? "bg-violet-700 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          Insurance databank
        </button>
        <Link href="/reference" className="ml-auto text-sm text-violet-700 underline underline-offset-2">
          ← Reference home
        </Link>
      </div>

      {error ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-900">{error}</div>
      ) : null}
      {message ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">{message}</div>
      ) : null}

      {tab === "ehr" ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,280px)_1fr]">
          <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Patients</p>
            <p className="mt-1 text-xs text-slate-600">
              Runtime overrides (UHIDs): {overrideUhids.length ? overrideUhids.join(", ") : "none"}
            </p>
            <ul className="mt-3 max-h-[60vh] space-y-1 overflow-y-auto text-sm">
              {ehrIndex.map((r) => (
                <li key={r.uhid}>
                  <button
                    type="button"
                    onClick={() => void loadEhrPatient(r.uhid)}
                    className={`w-full rounded px-2 py-1 text-left hover:bg-violet-50 ${
                      selectedUhid === r.uhid ? "bg-violet-100 font-medium text-violet-900" : "text-slate-800"
                    }`}
                  >
                    {r.name}
                    <span className="block font-mono text-[11px] text-slate-500">{r.uhid}</span>
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => void clearEhrOverrides()}
              className="mt-4 w-full rounded border border-slate-300 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Clear all EHR overrides
            </button>
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium text-slate-800">EHR editor</span>
              <button
                type="button"
                onClick={() => setEhrEditorMode("plain")}
                className={`rounded-md px-3 py-1 text-xs font-medium ${
                  ehrEditorMode === "plain" ? "bg-violet-700 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                Plain English chart
              </button>
              <button
                type="button"
                onClick={() => setEhrEditorMode("json")}
                className={`rounded-md px-3 py-1 text-xs font-medium ${
                  ehrEditorMode === "json" ? "bg-violet-700 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                JSON (advanced)
              </button>
              <button
                type="button"
                onClick={() => {
                  setEhrPlain(EHR_PLAIN_CHART_TEMPLATE);
                  setMessage("Starter plain chart loaded — edit fields and clinical notes, then save.");
                }}
                className="ml-auto rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Reset plain template
              </button>
            </div>
            {ehrEditorMode === "plain" ? (
              <>
                <p className="text-xs leading-relaxed text-slate-600">
                  Use lines like <code className="rounded bg-slate-100 px-1">Patient name:</code>,{" "}
                  <code className="rounded bg-slate-100 px-1">UHID:</code>, <code className="rounded bg-slate-100 px-1">Age:</code>,{" "}
                  <code className="rounded bg-slate-100 px-1">Insurer on file:</code> (Star Health or HDFC Ergo), then{" "}
                  <code className="rounded bg-slate-100 px-1">Clinical notes:</code> with normal paragraphs. NeMo reads the
                  structured chart the same way as the hand-maintained fixtures in{" "}
                  <code className="rounded bg-slate-100 px-1">core-patients.ts</code>.
                  Admission date must be <code className="rounded bg-slate-100 px-1">YYYY-MM-DD</code>.
                </p>
                <textarea
                  value={ehrPlain}
                  onChange={(e) => setEhrPlain(e.target.value)}
                  spellCheck
                  className="min-h-[420px] w-full rounded-lg border border-slate-300 bg-slate-50/80 p-3 font-mono text-xs leading-relaxed text-slate-900"
                />
              </>
            ) : (
              <>
                <label className="block text-sm font-medium text-slate-800">EHR JSON (full patient object)</label>
                <div className="mb-2 flex flex-wrap gap-2 rounded-lg border border-violet-200/70 bg-violet-50/60 p-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateEhrJson(
                        (p) => ({
                          ...p,
                          labs: [
                            ...(p.labs ?? []),
                            {
                              panel: "Custom lab panel",
                              collectedAt: p.admissionDate,
                              impression: "User-added lab signal for extraction behavior testing.",
                            },
                          ],
                        }),
                        "Added one lab panel row.",
                      )
                    }
                    className="rounded-md border border-violet-300 bg-white px-2.5 py-1 text-xs font-medium text-violet-900 hover:bg-violet-100"
                  >
                    + Add lab
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateEhrJson(
                        (p) => ({
                          ...p,
                          documents: [
                            ...(p.documents ?? []),
                            {
                              id: `img-${Date.now()}`,
                              kind: "CT",
                              title: "Custom imaging report",
                              effectiveDate: p.admissionDate,
                              summary: "User-added imaging report for extraction behavior testing.",
                            },
                          ],
                        }),
                        "Added one imaging/report document.",
                      )
                    }
                    className="rounded-md border border-violet-300 bg-white px-2.5 py-1 text-xs font-medium text-violet-900 hover:bg-violet-100"
                  >
                    + Add imaging/report
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateEhrJson(
                        (p) => ({
                          ...p,
                          specialistNotes: [
                            ...(p.specialistNotes ?? []),
                            {
                              specialty: "Clinical reviewer",
                              dated: p.admissionDate,
                              signed: true,
                              headline: "User-added clinician note for extraction behavior testing.",
                            },
                          ],
                        }),
                        "Added one clinician note.",
                      )
                    }
                    className="rounded-md border border-violet-300 bg-white px-2.5 py-1 text-xs font-medium text-violet-900 hover:bg-violet-100"
                  >
                    + Add clinician note
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateEhrJson(
                        (p) => ({ ...p, labs: (p.labs ?? []).slice(0, -1) }),
                        "Removed last lab row.",
                      )
                    }
                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    - Remove last lab
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateEhrJson(
                        (p) => ({
                          ...p,
                          documents: (p.documents ?? []).filter((d) => d.kind !== "CT" && d.kind !== "MRI" && d.kind !== "USG"),
                        }),
                        "Removed imaging documents (CT/MRI/USG).",
                      )
                    }
                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    - Remove imaging
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateEhrJson(
                        (p) => ({ ...p, specialistNotes: [] }),
                        "Cleared clinician notes.",
                      )
                    }
                    className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    - Clear clinician notes
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateEhrJson(
                        (p) => ({ ...p, policyNumberOnFile: `ACTIVE-${(p.policyNumberOnFile || "POLICY").replace(/^INACTIVE-/, "")}` }),
                        "Set policy status signal to active.",
                      )
                    }
                    className="rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-900 hover:bg-emerald-100"
                  >
                    Policy active
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateEhrJson(
                        (p) => ({ ...p, policyNumberOnFile: `INACTIVE-${(p.policyNumberOnFile || "POLICY").replace(/^ACTIVE-/, "")}` }),
                        "Set policy status signal to inactive.",
                      )
                    }
                    className="rounded-md border border-rose-300 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-900 hover:bg-rose-100"
                  >
                    Policy inactive
                  </button>
                </div>
                <textarea
                  value={ehrJson}
                  onChange={(e) => setEhrJson(e.target.value)}
                  spellCheck={false}
                  className="min-h-[420px] w-full rounded-lg border border-slate-300 bg-slate-50/80 p-3 font-mono text-xs leading-relaxed text-slate-900"
                />
              </>
            )}
            <div className="flex flex-wrap gap-2">
              {ehrEditorMode === "plain" ? (
                <button
                  type="button"
                  onClick={() => plainPreviewToJson()}
                  className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
                >
                  Parse into JSON (preview)
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => void saveEhr(false)}
                className="rounded-md bg-violet-700 px-4 py-2 text-sm font-medium text-white hover:bg-violet-800"
              >
                Save runtime override
              </button>
              <button
                type="button"
                onClick={() => void saveEhr(true)}
                className="rounded-md border border-violet-300 bg-violet-50 px-4 py-2 text-sm font-medium text-violet-900 hover:bg-violet-100"
              >
                Save permanently to disk
              </button>
              {selectedUhid ? (
                <button
                  type="button"
                  onClick={async () => {
                    const res = await fetch(`/api/mock/ehr?uhid=${encodeURIComponent(selectedUhid)}`, {
                      method: "DELETE",
                      credentials: "include",
                    });
                    if (res.ok) {
                      setMessage(`Removed override for ${selectedUhid}; chart falls back to repo fixture.`);
                      setSelectedUhid("");
                      setEhrJson("");
                      setEhrPlain(EHR_PLAIN_CHART_TEMPLATE);
                      await loadEhrIndex();
                    }
                  }}
                  className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
                >
                  Remove override for this UHID
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-sm font-medium text-slate-800">Insurer</label>
            <select
              value={policyInsurer}
              onChange={(e) => setPolicyInsurer(e.target.value as "Star Health" | "HDFC Ergo")}
              className="rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm"
            >
              <option value="Star Health">Star Health</option>
              <option value="HDFC Ergo">HDFC Ergo</option>
            </select>
            <button
              type="button"
              onClick={() => void loadPolicy(policyInsurer)}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              Reload active bank
            </button>
            <button
              type="button"
              onClick={() => void clearPolicyOverrides()}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              Clear all policy overrides
            </button>
          </div>
          <textarea
            value={policyJson}
            onChange={(e) => setPolicyJson(e.target.value)}
            spellCheck={false}
            className="min-h-[480px] w-full rounded-lg border border-slate-300 bg-slate-50/80 p-3 font-mono text-xs leading-relaxed text-slate-900"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void savePolicy(false)}
              className="rounded-md bg-violet-700 px-4 py-2 text-sm font-medium text-white hover:bg-violet-800"
            >
              Save runtime policy bank
            </button>
            <button
              type="button"
              onClick={() => void savePolicy(true)}
              className="rounded-md border border-violet-300 bg-violet-50 px-4 py-2 text-sm font-medium text-violet-900 hover:bg-violet-100"
            >
              Save permanently to disk
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
