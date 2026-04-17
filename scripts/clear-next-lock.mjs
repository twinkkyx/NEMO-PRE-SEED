import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
/** `next build` acquires `.next/lock` via native SWC; a crashed build can leave it and block the next run. */
const locks = [path.join(root, ".next", "lock")];

for (const p of locks) {
  try {
    fs.rmSync(p, { force: true });
  } catch {
    // ignore
  }
}
