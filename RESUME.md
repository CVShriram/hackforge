# HACKFORGE — Resume & Placement Material

This page turns HACKFORGE into reusable resume bullets, interview talking points and a short portfolio description. It describes the project truthfully. Do not add metrics that were not measured; fill them from `BENCHMARK_RESULTS.md` only after a real run.

---

## One-line summary

> Built HACKFORGE, an autonomous multi-agent software engineering platform on OpenCode: a chief orchestrator plus 21 specialists that plan, build, test, review and ship software through an 11-stage dependency graph with file-scope leasing and evidence-gated completion.

---

## Resume bullets (pick 3–5)

- Designed and built a **multi-agent orchestration platform** (1 orchestrator + 21 specialist agents) on OpenCode V2, with role-specific prompts, centralized permissions and least-privilege tooling.
- Implemented a **dependency-aware scheduling engine** in zero-dependency Node.js: 11 stages, 34 tasks, parallel batching, task leases, file-scope conflict prevention, attempt caps and escalation.
- Enforced **evidence-gated completion** so no task, test or deployment can be marked done without observed artifacts — eliminating the “tests passed” fabrication failure mode common to autonomous agents.
- Built a **verification loop** (developer → QA → debugger → QA → reviewer) with capped repair attempts and structured escalation, plus security review and automated testing stages.
- Wrote **11 reusable agent skills** and **7 slash commands**, with shared project memory across nine living documents (`PROJECT_BRIEF`, `ARCHITECTURE`, `API_CONTRACTS`, `TEST_REPORT`, etc.).
- Delivered a **real benchmark and live-orchestration harness** that runs the actual agent system through the CLI, parses the event stream, and records only observed results.
- Hardened the system with **central safety guards**: force-push denied, `.env`/key access denied, approval required for pushes, deploys and destructive commands, and a secret scanner in CI.
- Shipped GitHub-ready engineering: **27+ unit/integration tests**, structural config validation, GitHub Actions CI on Node 20/22/24, Dockerfile, install/uninstall scripts and professional documentation.

---

## Short portfolio blurb

HACKFORGE is an autonomous software engineering team for hackathons. A chief orchestrator reads a problem statement, decomposes it into an 11-stage delivery graph (problem intelligence → research → product planning → architecture → implementation → integration → testing → debugging → security/review → deployment → pitch), and delegates 34 tasks to 21 specialist agents across five disciplines.

Unlike a prompt pack, HACKFORGE ships a working state engine: tasks are leased, parallel agents are prevented from editing the same files, repair attempts are capped and escalated, and completion requires evidence. It includes a CLI, reusable skills, slash commands, shared project memory, a live orchestration test that proves specialists are actually invoked, an honest benchmark harness, CI, containers and full documentation.

The design prioritizes reliability and truthfulness over breadth: the demo path works, unmeasured results are labelled rather than invented, and irreversible actions require human approval.

---

## Technical skills demonstrated

| Area | Evidence in this repo |
| --- | --- |
| Multi-agent systems | 22 agents, orchestrator/subagent topology, routing table, escalation |
| Scheduling & state machines | `src/state.mjs`, DAG batching, leases, attempt caps, atomic persistence |
| System design | `docs/ARCHITECTURE.md`, trust boundaries, failure-mode table, scaling note |
| Node.js / ESM | zero-dependency engine and CLI, Node built-in test runner |
| Developer tooling | CLI UX, scaffolding, validation, environment doctor, installers |
| Testing | 27+ tests across scheduling, scopes, state, config parsing, CLI, validation |
| Security engineering | least-privilege permissions, secret scanning, safe defaults, threat notes |
| CI/CD & containers | GitHub Actions matrix, Dockerfile, docker-compose |
| Technical writing | README, architecture, CLI reference, testing, decisions, security policy |
| AI engineering | prompt design per role, skills, model-agnostic orchestration, cost/timeout controls |

---

## Interview talking points

**“Why not just one big prompt?”**
Because reliability and auditability break down. A single agent cannot be scheduled, parallelized, or held to per-task evidence. Decomposing into owned tasks with dependencies and write scopes makes failures local, visible and recoverable.

**“How do you stop agents from colliding?”**
Each task declares a write scope. Claims are rejected if scopes overlap an active lease, using normalized path comparison (equal, nested, or directory-prefix). Parallel batches are computed greedily and are reproducible. Git worktrees remain available for genuinely risky experiments.

**“How do you stop the agent from lying about tests?”**
Completion requires a non-empty evidence string, and the QA stage must paste real command output. The harness cannot understand arbitrary artifacts, so the orchestrator verifies them before recording evidence. Unmeasured benchmark values are `null`, never estimated.

**“What happens when a fix fails repeatedly?”**
Attempts are capped at three. On the third failure the task becomes `blocked` and the orchestrator escalates with the cause, attempted fixes and options, rather than looping forever.

**“What is the biggest scaling limitation?”**
The state file is a single JSON document and claims are not cross-process locked. The intended model is one orchestrator per project. Adding concurrent orchestrators would require a lockfile and an append-only log. This is documented, not hidden.

---

## What to show in a demo

1. `hackforge init` on a fresh folder — show the nine memory documents and `state.json`.
2. `hackforge status` — show the 11-stage board and ready parallel batches.
3. Launch `/hackforge` in OpenCode with a real problem — show two specialists starting in parallel.
4. Show `claim` rejecting an overlapping scope.
5. Show `complete` refusing without evidence.
6. Show `fail` three times → `blocked` + escalation.
7. `npm run validate` — show the DAG, agents, skills, permissions and secret scan passing.
8. `npm run live-test` — show a specialist actually launched and a task completed with evidence.

Steps 7–8 are the differentiator: they prove the system is real, not a folder of Markdown.

### Verified evidence (2026-12-08)

- `npm run live-test` exited `0` in 149.7s, launched `problem-analyst`, and completed task `1.1` with a 10,864-byte, 111-line `PROBLEM_BRIEF.md` that separated `[FACT]` from `[ASSUMPTION]`.
- `hackforge bench --profile plan` ran all three problems. The results are recorded verbatim: one 20-minute timeout while five tasks deep, and two stops on the provider's free-usage limit (HTTP 429). No pass was fabricated.
- 50 unit/integration tests and `hackforge validate` pass on the same checkout.

---

## Honest framing

- HACKFORGE coordinates OpenCode; output quality depends on the configured model.
- It is Windows-first and cross-platform; Windows is the most exercised path.
- The benchmark harness measures orchestration behaviour; it does not yet parse the generated project’s own test results.
- Production deployment always requires human approval and is not performed automatically.

Use these limitations as maturity signals in interviews — they show judgement about scope and risk, not gaps to hide.
