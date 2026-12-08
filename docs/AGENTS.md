# HACKFORGE Agent Team

> Source of truth: `src/stages.mjs` (`AGENT_ROLES`) and `.opencode/agents/*.md`.
> Permissions live in `opencode.jsonc`.

## Roster

| Agent | Group | Mode | Edit | Primary stage |
| --- | --- | --- | --- | --- |
| `hackforge` | Orchestration | primary | yes | All |
| `problem-analyst` | Strategy | subagent | scoped | S1 |
| `researcher` | Strategy | subagent | scoped | S1 |
| `innovation-agent` | Strategy | subagent | scoped | S2 |
| `judge-simulator` | Strategy | subagent | scoped | S1–S2 |
| `product-manager` | Product & Design | subagent | yes | S2–S3 |
| `system-architect` | Product & Design | subagent | yes | S4 |
| `ui-ux-designer` | Product & Design | subagent | yes | S4 |
| `frontend-architect` | Product & Design | subagent | yes | S4 |
| `backend-architect` | Product & Design | subagent | yes | S4 |
| `database-engineer` | Product & Design | subagent | yes | S4 |
| `frontend-developer` | Engineering | subagent | yes | S5 |
| `backend-developer` | Engineering | subagent | yes | S5 |
| `ai-ml-engineer` | Engineering | subagent | yes | S5–S6 |
| `integration-engineer` | Engineering | subagent | yes | S5–S6 |
| `qa-engineer` | Quality | subagent | yes | S7–S8 |
| `debugging-engineer` | Quality | subagent | yes | S8–S9 |
| `security-engineer` | Quality | subagent | scoped | S9 |
| `code-reviewer` | Quality | subagent | scoped | S9 |
| `devops-engineer` | Delivery | subagent | yes | S10 |
| `deployment-engineer` | Delivery | subagent | yes | S10 |
| `pitch-agent` | Delivery | subagent | yes | S11 |

“Scoped” means the agent can edit only a narrow documented directory (for example `docs/analysis/problem/`).

## Standard prompt contract

Every agent prompt contains these sections, validated by `hackforge validate`:

1. **Role** — who the agent is and what it optimizes.
2. **Responsibilities** — the work it owns.
3. **Inputs** — documents, data and collaborators it depends on.
4. **Outputs** — the exact files or artifacts it produces.
5. **Working rules** — constraints and anti-patterns.
6. **Collaboration** — handoffs and who it talks to.
7. **Error handling** — what to do when blocked.
8. **Verification** — the checklist that must pass before completion.

Agents are told to read existing files before writing, never edit outside their lease, never fabricate evidence, and report exact commands and observed output.

## Routing table

| Stage | Lead | Supporting |
| --- | --- | --- |
| S1 Problem intelligence | problem-analyst | researcher, judge-simulator |
| S2 Research and ideas | innovation-agent | judge-simulator, product-manager |
| S3 Product planning | product-manager | judge-simulator |
| S4 Architecture | system-architect | database-engineer, ui-ux-designer, backend-architect, frontend-architect |
| S5 Implementation | backend-developer, frontend-developer | ai-ml-engineer, integration-engineer |
| S6 Integrations | ai-ml-engineer, integration-engineer | backend-developer |
| S7 Testing | qa-engineer | debugging-engineer |
| S8 Debugging | debugging-engineer | qa-engineer |
| S9 Review | security-engineer, code-reviewer | debugging-engineer |
| S10 Delivery | devops-engineer, deployment-engineer | qa-engineer |
| S11 Pitch | pitch-agent | product-manager |

## Permissions summary

- Only `hackforge` may launch subagents.
- Every specialist has an explicit `subagent * deny` rule.
- Read-only strategy/review agents deny edits outside their documentation scope.
- Global rules deny force-push and `.env`/key access, and ask before pushes, repository creation, production deploys and destructive commands.

## Parallel-safe lanes

These pairs have disjoint scopes and are launched together by the orchestrator:

- problem-analyst + researcher
- frontend-developer + backend-developer (different directories)
- security-engineer + code-reviewer
- devops-engineer CI + containerization

The orchestrator never runs a reviewer while its target is being edited.

## Adding an agent

1. Add the role to `AGENT_ROLES` in `src/stages.mjs`.
2. Create `.opencode/agents/<id>.md` with all required sections.
3. Add permissions in `opencode.jsonc` (deny nested subagents).
4. Assign it at least one task in `TASKS`.
5. Run `npm test` and `npm run validate`.
