---
description: Start HACKFORGE on a hackathon problem and drive the full 11-stage workflow autonomously.
agent: hackforge
---

Start a HACKFORGE engagement for this problem statement:

$ARGUMENTS

If `.hackforge/state.json` does not exist, initialize the workspace now with a sensible project name, then begin Stage 1. If it already exists, read `PROJECT_STATE.md`, `PROJECT_BRIEF.md`, `DECISIONS.md` and the current stage documents, run `hackforge status`, and resume from the last verified point.

Rules:
- Delegate every stage task to its owner specialist subagent; do not simulate their work.
- Claim the task before launching the specialist, and verify artifacts before marking it complete.
- Run independent tasks in parallel only when their write scopes do not overlap.
- Never fabricate research, tests, benchmarks, deployment results or user quotes.
- Ask before creating/pushing a GitHub repository, deploying to production, or performing irreversible actions.
- Continue milestone by milestone and report: stage, tasks completed, evidence, remaining blockers, next batch.
