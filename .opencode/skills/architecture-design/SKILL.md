---
name: Architecture Design
description: Design the simplest reliable architecture for a hackathon MVP, with trust boundaries, failure modes and explicit tradeoffs.
---

# Architecture Design

Use this after the MVP is frozen and before implementation starts.

## Inputs

- `PROJECT_BRIEF.md`, acceptance criteria, constraints.
- Research on APIs, hosting and data.
- Team/agent capacity and timebox.

## Workflow

1. **Write the context.** One paragraph: users, system, external services, what is out of scope.
2. **List quality attributes.** Demo reliability, latency, cost, security, build speed. Rank them; do not pretend all are equal.
3. **Choose the shape.** Default: one web app + one API + one database + external APIs. Justify every extra component.
4. **Assign responsibilities.** Each component owns a clear job and has one owner agent.
5. **Draw the data flow.** Include the demo path and at least one failure path. Mark trust boundaries.
6. **Define contracts.** Point to `API_CONTRACTS.md`, `DATABASE_SCHEMA.md`, and the UI flow doc.
7. **Enumerate failure modes.** For each external dependency: timeout, retry, fallback, user-visible behavior.
8. **Define secrets and auth.** Server-only secrets, least privilege, no client trust for authorization.
9. **Define deployment topology.** Runtime, ports, env vars, health check, persistence, scaling limit.
10. **Record decisions.** Use ADRs for anything a reviewer might question.

## Default stack heuristics

| Need | Prefer | Avoid |
| --- | --- | --- |
| UI + API | Next.js or a small Vite + Node app | microservices |
| Database | Postgres/SQLite managed or local | polyglot persistence |
| AI | One provider + adapter + fixture fallback | agent frameworks for a single call |
| Auth | Hosted auth or signed session cookie | custom crypto |
| Files | Object storage with signed URLs | local disk in production |

## Output template

```markdown
# Architecture
## Context and scope
## Quality attributes
## Components and owners
## Data flow (success + failure)
## Trust boundaries and secrets
## Contracts (links)
## Failure modes and fallbacks
## Deployment topology
## Decisions (ADR links)
## First scaling bottleneck
```

## Verification

- [ ] Every MVP capability maps to a component and a data flow.
- [ ] Every external dependency has timeout/retry/fallback.
- [ ] No secret reaches the browser.
- [ ] The topology names ports, env vars and health checks.
- [ ] The design fits the timebox and available skills.
- [ ] A reviewer can identify the first bottleneck.

## Anti-patterns

- Designing for millions of users in a 48-hour hackathon.
- Adding a component because it is interesting.
- Leaving failure behaviour unspecified.
- Drawing boxes without data or ownership.
