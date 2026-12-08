---
description: Run HACKFORGE stages S4–S6: architecture, database, UI, frontend/backend build and integrations.
agent: hackforge
---

Build the MVP for this engagement, starting from the first incomplete task in stages S4–S6.

$ARGUMENTS

Protocol:
1. `hackforge status` and `hackforge next --json`.
2. Complete architecture/design tasks (S4) in dependency order: `system-architect`, `database-engineer`, `ui-ux-designer`, `backend-architect`, `frontend-architect`.
3. Build S5 in parallel where scopes are disjoint: `backend-developer` on `backend/`, `frontend-developer` on `frontend/`, `ai-ml-engineer` on `ai/`. Claim exact scopes that match the real folder layout.
4. Run `integration-engineer` for the end-to-end seam and third-party APIs.
5. Verify every deliverable yourself: build command, server start, browser path, real API response. Mark tasks complete only with evidence.
6. Never fabricate a working integration. If a credential is missing, implement the fallback and mark live mode blocked.

Report: what works, exact run commands, what is broken, and remaining blockers.
