# NeMo prototype

NeMo is a Next.js prototype for hospital pre-authorisation workflows with a **two-way model**:

1. **Doctor side**: automate and improve physician medical-necessity justification drafts.
2. **Patient side**: provide plain-language policy coverage guidance before discharge surprises.

Hospital TPA teams are modeled as a **forwarding desk** (compile + route), not as clinical decision-makers.

## Core demo flows

- **Forwarding desk (admin/tpa demo user)**
  - Creates routed PA cases from chart-linked mock EHR data.
  - Runs eligibility cross-checks.
  - Compiles attachments and routes case to treating physician.
- **Treating physician**
  - Reviews clinical package + justification.
  - Signs off to forward to insurer.
- **Patient**
  - Uses a dedicated policy coverage advisor view (`/coverage`) to understand potential denial / out-of-pocket risk.

## Demo credentials

All demo passwords are `demo`:

- `tpa@nemo.demo` (forwarding desk)
- `doctor@nemo.demo` (treating physician)
- `patient@nemo.demo` (patient coverage advisor)

## Local development

```bash
npm ci
npm run dev
```

Open `http://localhost:3000/login`.

## Quality checks

Before shipping changes, run:

```bash
npm run lint
npm run build
```

CI runs the same commands.
