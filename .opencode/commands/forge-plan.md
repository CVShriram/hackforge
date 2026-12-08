---
description: Run HACKFORGE stages S1–S3: problem analysis, research, idea selection and demo-first MVP definition.
agent: hackforge
---

Run only stages **S1, S2 and S3** for this engagement unless they are already complete.

$ARGUMENTS

Protocol:
1. `hackforge status` and `hackforge next --json`.
2. Launch `problem-analyst` (1.1) and `researcher` (1.2) in parallel because their scopes are disjoint.
3. Verify their artifacts, then run `judge-simulator` (1.3, 2.2), `innovation-agent` (2.1), and `product-manager` (2.3, 3.1, 3.2) in dependency order.
4. Ensure the final output includes: problem brief, cited research, 10+ ideas, weighted evaluation, decision record, MVP brief, roadmap and Given/When/Then acceptance criteria.
5. Stop before implementation. Update `PROJECT_STATE.md` with the next action and report the selected idea plus MVP capabilities.

Do not fabricate research sources or judge evidence. Mark unknown facts UNVERIFIED.
