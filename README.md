# HACKFORGE

[![CI](https://github.com/CVShriram/hackforge/actions/workflows/ci.yml/badge.svg)](https://github.com/CVShriram/hackforge/actions/workflows/ci.yml)

**An autonomous multi-agent software engineering team for hackathons, built on OpenCode V2.**

HACKFORGE turns a problem statement into a planned, built, tested, reviewed, and pitch-ready product. A chief orchestrator runs a real 11-stage delivery graph, delegates each task to one of 21 specialist agents, enforces file-scope leases so parallel agents never collide, and refuses to mark work complete without evidence.

It is not a prompt pack. It is a working orchestration system: a dependency-aware state engine, a CLI that schedules and audits work, OpenCode agent/permission configuration, reusable skills, slash commands, a live integration test, and an honest benchmark harness.

---

## Why this exists

Hackathon teams usually fail for process reasons, not coding reasons:

- They solve a vaguely understood problem.
- They let one person own every part of the build.
- They discover integration failures at 3 a.m.
- They claim tests pass without running them.
- They demo something different from what they built.

HACKFORGE makes those failures structural rather than accidental. The plan is a DAG. Work is leased. Completion requires evidence. Review and security are stages, not afterthoughts. The final gate is a verified demo path, not a checklist of generated files.

---

## What is included

| Layer | Contents |
| --- | --- |
| Orchestrator | `hackforge` — primary agent that plans, delegates, verifies and reports |
| Specialists | 21 subagents across Strategy, Product & Design, Engineering, Quality and Delivery |
| Skills | 11 reusable skills (problem analysis → pitch preparation) |
| Commands | 7 slash commands for status, planning, building, testing, shipping and benchmarking |
| Engine | Zero-dependency Node.js 20+ ESM CLI and state machine |
| Delivery plan | 11 stages, 34 tasks, explicit owners, dependencies, write scopes and acceptance gates |
| Project memory | 9 shared documents generated into every workspace |
| Quality | Unit tests, config validation, secret scanning, live orchestration test |
| Delivery | GitHub Actions CI, Dockerfile, install/uninstall scripts |
| Evidence | Real benchmark harness that records only observed results |

The brief listed 20 specialists but named 21 roles. All 21 are implemented rather than dropping a discipline.

---

## Architecture

```text
                    +-----------------------------+
                    |          hacker/user        |
                    +--------------+--------------+
                                   |
                          /hackforge | hackforge CLI
                                   v
        +--------------------------------------------------+
        |              hackforge (orchestrator)            |
        |  read state -> next batches -> claim -> launch   |
        |  verify artifacts -> complete/fail -> escalate   |
        +----+----------------+----------------+-----------+
             |                |                |
     file-scope leases   dependency DAG   evidence gates
             |                |                |
   +---------v----+  +--------v-------+  +-----v----------+
   | Strategy     |  | Product & Design|  | Engineering    |
   | 4 agents     |  | 6 agents        |  | 4 agents       |
   +--------------+  +-----------------+  +----------------+
   +--------------+  +-----------------+  +----------------+
   | Quality      |  | Delivery        |  | Shared memory  |
   | 4 agents     |  | 3 agents        |  | 9 documents    |
   +--------------+  +-----------------+  +----------------+
```

### The 11-stage delivery graph

```text
S1  Problem intelligence
S2  Research and idea selection
S3  Product planning and MVP
S4  Architecture and database design
S5  Frontend and backend implementation  (parallel lanes)
S6  AI and API integration
S7  Automated testing
S8  Debugging and repair
S9  Security and code review            (parallel lanes)
S10 Deployment and verification
S11 Pitch and demo preparation
```

Each task declares:

- an **owner** agent,
- its **dependencies**,
- a **write scope** (the only files it may edit),
- required **outputs**,
- an **acceptance** gate that a human or test can observe.

The CLI computes ready tasks, groups non-conflicting tasks into parallel batches, and blocks any claim whose scope overlaps an active lease.

### The verification loop

```text
developer → qa-engineer → (failures) debugging-engineer → qa-engineer → code-reviewer
```

- QA must run the real test command and paste the output.
- The debugger must reproduce, state the root cause, apply the minimal fix, and add a regression test.
- Repair attempts are capped at 3; after that the task becomes `blocked` and is escalated with evidence.
- A task cannot be completed without an `--evidence` string.

---

## Quick start

### Requirements

- Node.js **20+**
- Git
- OpenCode **V2** with a configured model
- Windows PowerShell, macOS, or Linux

> Scripted runs (`hackforge bench`, `npm run live-test`) pass `--model` explicitly because the background service has no default model. HACKFORGE picks the first model reported by `opencode models`; override it with `HACKFORGE_MODEL=provider/model` (for example `opencode/big-pickle`).

### 1. Install the agent team

Global install (recommended for using HACKFORGE on any project):

```powershell
git clone https://github.com/CVShriram/hackforge.git
cd hackforge
node scripts/install.mjs --scope global --set-default
```

The installer copies agents, skills and commands into your OpenCode config, merges permissions and safety guards, backs up any conflicting config, and writes an install manifest so it can be reversed. It does not overwrite unrelated settings.

Project-only install:

```powershell
node scripts/install.mjs --scope project --target C:\path\to\project
```

Uninstall:

```powershell
node scripts/uninstall.mjs --scope global --restore-config
```

> `--set-default` makes `hackforge` the default OpenCode agent. Omit it to keep your current default and start HACKFORGE with `/hackforge`.

### 2. Initialize a project

```powershell
hackforge init . --problem "A campus lost-and-found app with photo-based matching"
```

This creates the nine memory documents, `AGENTS.md`, the runtime state file and the working directories. It refuses to overwrite an initialized project without `--force`.

If `hackforge` is not on your PATH, run `node bin/hackforge.mjs` instead.

### 3. Run the team

In OpenCode:

```text
/hackforge Build a campus lost-and-found app with photo-based matching
```

Or resume with `/forge-status`, run only planning with `/forge-plan`, build with `/forge-build`, test with `/forge-test`, and ship with `/forge-ship`.

The orchestrator reads the state, claims ready tasks on behalf of their owners, launches specialists in parallel where scopes are disjoint, verifies artifacts, and records evidence.

---

## CLI

```text
hackforge init [dir] --problem "<statement>" [--name <name>] [--force]
hackforge status [--dir <dir>] [--json]
hackforge next [--dir <dir>] [--json]
hackforge claim <task-id> --agent <owner> [--ttl <minutes>] [--scope <path,...>]
hackforge renew <task-id> --agent <owner> [--ttl <minutes>]
hackforge release <task-id> [--agent <owner>]
hackforge complete <task-id> --agent <owner> --evidence "<real result>"
hackforge fail <task-id> --agent <owner> --reason "<observed failure>"
hackforge skip <task-id> --reason "<why>" --force
hackforge validate [--dir <dir>] [--json]
hackforge doctor [--dir <dir>] [--json]
hackforge bench [--profile plan|full] [--problems a,b] [--timeout <minutes>]
```

`claim` enforces ownership, dependencies and file-scope conflicts. `complete` requires evidence. `fail` increments the attempt counter and escalates after three failures.

See [docs/CLI.md](docs/CLI.md) for the full reference and JSON output shapes.

---

## The team

### Orchestration

- **hackforge** — plans, delegates, verifies, maintains memory, protects the demo path.

### Strategy

- **problem-analyst** — users, pain, constraints, judging criteria, demo surface.
- **researcher** — comparables, prior art, APIs, datasets, cited evidence.
- **innovation-agent** — differentiated ideas with a 90-second demo for each.
- **judge-simulator** — weighted rubric scoring and adversarial red-teaming.

### Product & Design

- **product-manager** — demo-first MVP, roadmap, acceptance criteria, decisions.
- **system-architect** — components, data flow, trust boundaries, failure modes.
- **ui-ux-designer** — journeys, wireframes, component states, accessibility.
- **frontend-architect** — routes, state, data fetching, build commands.
- **backend-architect** — endpoints, schemas, auth, errors, idempotency.
- **database-engineer** — entities, indexes, migrations, seed data, retention.

### Engineering

- **frontend-developer** — accessible UI with every state implemented.
- **backend-developer** — validated API, persistence, auth, health checks.
- **ai-ml-engineer** — prompts, guardrails, evaluation, latency, fallback.
- **integration-engineer** — end-to-end seams, adapters, retries, webhooks.

### Quality

- **qa-engineer** — deterministic tests, honest reports, real counts.
- **debugging-engineer** — reproduce, root-cause, minimal fix, regression.
- **security-engineer** — secrets, authz, injection, headers, AI risks.
- **code-reviewer** — correctness, maintainability, tests, file:line findings.

### Delivery

- **devops-engineer** — CI/CD, containers, caching, secret-safe pipelines.
- **deployment-engineer** — host selection, approval, verification, rollback.
- **pitch-agent** — 3-minute narrative, demo script, backup plan, README.

Every agent prompt includes role, responsibilities, inputs, outputs, collaboration rules, error handling and verification. Permissions live in `opencode.jsonc`; read-only agents deny edits, and every specialist denies nested subagents to prevent runaway recursion.

---

## Skills and commands

Skills live in `.opencode/skills/<id>/SKILL.md` and are loaded by agents when relevant:

`problem-analysis`, `competitor-research`, `rapid-prototyping`, `architecture-design`, `uiux-implementation`, `api-integration`, `debugging`, `automated-testing`, `security-review`, `deployment`, `pitch-preparation`.

Commands live in `.opencode/commands/`:

| Command | Purpose |
| --- | --- |
| `/hackforge` | Start or resume an engagement |
| `/forge-status` | Show stage board, leases, blockers and next batch |
| `/forge-plan` | Run S1–S3 only |
| `/forge-build` | Run S4–S6 (architecture + build + integration) |
| `/forge-test` | Run the S7–S8 quality loop |
| `/forge-ship` | Run S9–S11 (review, deploy prep, pitch) |
| `/forge-benchmark` | Run the real benchmark harness |

---

## Shared project memory

Every initialized workspace gets:

| File | Purpose |
| --- | --- |
| `PROJECT_BRIEF.md` | Problem, user, pitch, MVP, non-goals, demo path |
| `PROJECT_STATE.md` | Current stage, blockers, next action, metrics |
| `ROADMAP.md` | Timebox, critical path, parallel lanes, cut lines |
| `ARCHITECTURE.md` | Components, data flow, trust boundaries, failure modes |
| `API_CONTRACTS.md` | Endpoints, schemas, auth, errors, idempotency |
| `DATABASE_SCHEMA.md` | Entities, indexes, migrations, retention |
| `DECISIONS.md` | Append-only decisions with alternatives and evidence |
| `TEST_REPORT.md` | Real commands, environment, counts, failures |
| `DEPLOYMENT.md` | Target, env vars, verification, rollback |

The runtime board is `.hackforge/state.json`. Do not hand-edit it during a run; use the CLI.

---

## Testing and validation

```powershell
npm test                         # unit/integration tests for the engine
npm run validate                 # agents, skills, commands, permissions, DAG, secrets
npm run doctor                   # Node, Git, OpenCode version, config
npm run live-test                # launches the real orchestrator and verifies specialist use
npm run check                    # tests + validation
```

`npm run validate` checks that:

- the DAG is acyclic and every task has an owner, scope and acceptance gate,
- all 22 agents exist with required sections and correct modes,
- all 11 skills and 7 commands exist and are well-formed,
- permissions deny nested subagents and unsafe shell patterns,
- no secret or `.env` file is committed,
- all nine project-memory templates exist.

The **live test** is the important one: it creates a sandbox project, runs the real `hackforge` agent through the OpenCode CLI, parses the JSON event stream, and asserts that a specialist was actually launched and that state was updated. Configuration files alone do not pass it.

> **Recorded 2026-12-08:** the live test exited `0` in 149.7s, launched `problem-analyst`, and completed task `1.1` with a verified 10.8 KB evidence file. The `plan` benchmark was run on all three problems; one timed out at 20 minutes while progressing, two stopped on the provider's free-usage limit (HTTP 429). Results are recorded verbatim in [BENCHMARK_RESULTS.md](BENCHMARK_RESULTS.md).

See [TESTING.md](TESTING.md) for details and how to run the test suite on a clean machine.

---

## Benchmarks

HACKFORGE ships three problem statements and a harness that runs the real orchestrator:

| ID | Problem | Focus |
| --- | --- | --- |
| `campus-lost-and-found` | Photo-based lost & found | Consumer UX, AI matching |
| `clinic-waitlist` | Fair waitlist optimization | Ops workflow, privacy, fallback |
| `accessible-transit` | Accessible journey planner | APIs, accessibility, civic impact |

```powershell
hackforge bench --profile plan
```

The harness records wall-clock time, exit code, plan completion, completed tasks, detected specialist launches and provider-reported usage. Values that were not measured are `null`/`—`. Raw event logs stay under `.hackforge/bench/` and are gitignored.

Results are in [`BENCHMARK_RESULTS.md`](BENCHMARK_RESULTS.md) and [`benchmarks/results/`](benchmarks/results/). Read the caveats: a single run is not a stable benchmark, and model behaviour varies.

---

## Safety model

HACKFORGE is designed to do useful work without doing irreversible damage:

- **Denied globally:** force-push, editing `.env`, reading `.env`, editing PEM/key files.
- **Ask first:** `git push`, repository creation, production deploys, `npm publish`, `terraform apply`, `kubectl apply`, destructive resets and removals.
- **Specialist isolation:** only the orchestrator can launch subagents.
- **No secret leakage:** `.env` is gitignored; `.env.example` holds names only; validation scans for common key formats.
- **No fabricated success:** completion requires evidence; test reports must contain real output; benchmarks record observed values only.
- **Human approval gates:** publishing a repository, deploying to production, spending money, or deleting data always requires the user.

The generated project also gets a `.gitignore` that excludes `.env`, runtime sandboxes and build output.

---

## Repository layout

```text
hackforge/
├── .opencode/
│   ├── agents/           22 agent prompts
│   ├── skills/           11 reusable skills
│   └── commands/         7 slash commands
├── bin/hackforge.mjs     CLI entry point
├── src/
│   ├── stages.mjs        canonical 11-stage DAG and agent roster
│   ├── state.mjs         leases, scheduling, escalation, persistence
│   ├── scaffold.mjs      workspace creation
│   ├── validate.mjs      repository and secret validation
│   ├── doctor.mjs        environment checks
│   ├── benchmark.mjs     real benchmark harness
│   ├── cli.mjs           command dispatch
│   └── lib/              fs, JSONC, frontmatter, scopes, process
├── templates/project/    9 shared-memory templates
├── test/                 unit and integration tests
├── scripts/              install, uninstall, verify, live test
├── benchmarks/           problems, harness notes, recorded results
├── docs/                 architecture, CLI, decisions, agents
├── opencode.jsonc        permissions and default agent
├── AGENTS.md             contributor/agent instructions
├── TESTING.md            how the system is verified
├── BENCHMARK_RESULTS.md  recorded benchmark runs (observed only)
├── RESUME.md             portfolio, resume bullets and demo script
├── Dockerfile            reproducible container for the CLI
└── .github/workflows/    CI
```

---

## Design decisions

- **Zero runtime dependencies.** The engine uses only Node built-ins, so it starts instantly and has no supply-chain surface.
- **Markdown agents, central permissions.** Agent identity and instructions are declarative; permissions are auditable in one JSONC file.
- **File-scope leases instead of branches by default.** Parallel agents on disjoint paths are safe without worktree overhead. Git worktrees remain the right tool for high-risk isolated experiments and are supported by OpenCode.
- **Evidence-gated completion.** A task cannot be completed without an observed artifact or command result.
- **Plan and full benchmark profiles.** Planning can be measured cheaply and repeatedly; full builds are explicit, expensive and opt-in.
- **Honest reporting.** Unknown values are `UNVERIFIED` or `null`, never invented.

More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [DECISIONS.md](docs/DECISIONS.md).

---

## Limitations

- HACKFORGE coordinates OpenCode; it does not replace the model. Output quality depends on the configured model.
- The benchmark harness measures orchestration behaviour; it does not yet auto-parse the generated project's test results.
- File-scope leases are path-based. Two agents editing different files in the same directory may still create semantic conflicts; reviewers catch those.
- Deployment is host-agnostic by design. The deployment engineer must still choose a host and obtain credentials.
- A single benchmark run is not statistically meaningful.
- Windows is the primary tested platform; macOS/Linux are supported but less exercised.

---

## License

MIT. See [LICENSE](LICENSE).
