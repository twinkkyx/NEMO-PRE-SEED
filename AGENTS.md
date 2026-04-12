<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Cloud Agents (Cursor) and autonomous verification

**Enabling Cloud Agents** is done in your Cursor account, not only in this repo:

1. Connect **GitHub** (or GitLab) with read/write access to this repository — see [Cloud Agents](https://cursor.com/docs/cloud-agent) and onboarding at [cursor.com/onboard](https://cursor.com/onboard).
2. In Cursor **Dashboard → Settings**, turn on **[on-demand usage](https://cursor.com/docs/account/teams/pricing#on-demand-usage)** (Cloud Agents bill as API usage).
3. Start agents from [cursor.com/agents](https://cursor.com/agents), from the desktop **Cloud** agent dropdown, or with **`@cursor`** on GitHub PRs/issues (if that integration is installed for your org).
4. Optional: add **secrets** for this repo at [cursor.com/dashboard/cloud-agents](https://cursor.com/dashboard/cloud-agents) (e.g. `SESSION_SECRET`, DB URLs) so cloud runs match production-like checks.

**Autonomous error checking in this prototype:**

- **GitHub Actions** (`.github/workflows/ci.yml`) runs `npm ci`, `npm run lint`, and `npm run build` on pushes, PRs, manual dispatch, and a daily schedule. Fix failures until CI is green; Cloud Agents can use the same log output as humans.
- **Project hook** (`.cursor/hooks.json` + `.cursor/hooks/on-stop-verify.cjs`) runs after each **agent** turn (`stop` event): by default it runs **`npm run build`** only; if the build fails, Cursor may auto-submit a **follow-up** so the agent can fix issues (bounded by `loop_limit`). Cloud Agents [run these hooks](https://cursor.com/docs/cloud-agent) from the repo.
  - To skip the hook locally when it is too slow: `NEMO_SKIP_VERIFY_HOOK=1`.
  - To also run **ESLint inside the hook** (stricter; use when the repo is lint-clean): `NEMO_HOOK_INCLUDE_LINT=1`.

Before declaring a task done, always ensure **`npm run lint`** and **`npm run build`** succeed (same commands as CI).
