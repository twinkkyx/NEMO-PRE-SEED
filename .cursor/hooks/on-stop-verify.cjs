#!/usr/bin/env node
/**
 * Cursor `stop` hook: after an agent turn completes, run lint + build.
 * On failure, emits followup_message so the agent loop can self-correct (up to loop_limit).
 *
 * Skip locally when slow: NEMO_SKIP_VERIFY_HOOK=1
 * Include ESLint in the hook (stricter; may auto-follow up on failures): NEMO_HOOK_INCLUDE_LINT=1
 * Build only (default): omit NEMO_HOOK_INCLUDE_LINT — CI still runs lint + build on GitHub.
 */
"use strict";

const { spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "../..");

if (process.env.NEMO_SKIP_VERIFY_HOOK === "1") {
  process.stdout.write("{}\n");
  process.exit(0);
}

try {
  fs.readFileSync(0, "utf8");
} catch {
  /* stdin optional */
}

function runShell(label, cmd) {
  const r = spawnSync(cmd, {
    cwd: root,
    encoding: "utf8",
    shell: true,
    env: { ...process.env, FORCE_COLOR: "0" },
    maxBuffer: 20 * 1024 * 1024,
  });
  const out = `${r.stdout || ""}${r.stderr || ""}`.trimEnd();
  const status = typeof r.status === "number" ? r.status : 1;
  return { ok: status === 0, out, status, label };
}

const chunks = [];

if (process.env.NEMO_HOOK_INCLUDE_LINT === "1") {
  const lint = runShell("lint", "npm run lint");
  if (!lint.ok) {
    chunks.push(
      "`npm run lint` failed. Fix every ESLint issue, save, and finish the turn again.\n\n```\n",
      lint.out.slice(-8000),
      "\n```",
    );
  }
}

const build = runShell("build", "npm run build");
if (!build.ok) {
  chunks.push(
    "`npm run build` failed. Fix TypeScript / Next.js build errors, save, and finish the turn again.\n\n```\n",
    build.out.slice(-10000),
    "\n```",
  );
}

if (chunks.length > 0) {
  process.stdout.write(
    JSON.stringify({
      followup_message: chunks.join(""),
    }) + "\n",
  );
} else {
  process.stdout.write("{}\n");
}
