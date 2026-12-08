# Project State — {{PROJECT_NAME}}

> Single source of truth for delivery progress. The orchestrator updates this file
> after every milestone. Machine-readable state lives in `.hackforge/state.json`.

- Problem: {{PROBLEM}}
- Created: {{DATE}}
- Current stage: **S1 — Problem Intelligence**
- Status: `in_progress`
- Blockers: none
- Next action: claim task `1.1` (problem-analyst) and task `1.2` (researcher) in parallel.

## Stage board

| Stage | Name | Status | Exit gate |
| --- | --- | --- | --- |
{{STAGE_TABLE}}

## Active work

| Task | Owner | Scope | Lease expires |
| --- | --- | --- | --- |
| — | — | — | — |

## Completed milestones

| Date | Milestone | Evidence |
| --- | --- | --- |
| {{DATE}} | Workspace initialized | `.hackforge/state.json` created ({{TASK_COUNT}} tasks) |

## Escalations

_None._

## Metric snapshot

- Tasks complete: 0 / {{TASK_COUNT}}
- Test pass rate: not measured
- Unresolved P0/P1 bugs: unknown
- Deployment verified: no

## How to update

1. Run `hackforge status` before starting work.
2. Run `hackforge next` to see the dependency-safe parallel batch.
3. Claim with `hackforge claim <task> --agent <owner>`.
4. Complete only with real evidence: `hackforge complete <task> --agent <owner> --evidence "..."`.
5. Update this file and `ROADMAP.md` when a stage gate passes.
