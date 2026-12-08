# HACKFORGE Architecture

> Status: implemented · Source of truth: `src/stages.mjs`, `src/state.mjs`, `src/cli.mjs`

## 1. Context

HACKFORGE is a coordination layer on top of OpenCode V2. OpenCode supplies the model, tool execution and agent runtime. HACKFORGE supplies:

- the delivery plan (what must happen, in what order, by whom),
- the scheduler (what can run now, in parallel, without file conflicts),
- the memory (shared project documents and a machine-readable state file),
- the guardrails (permissions, approvals, evidence requirements),
- the evaluation (live test and benchmarks).

The system runs locally. There is no server, database or hosted control plane. The only runtime state is `.hackforge/state.json` inside the target project.

## 2. Quality attributes (ranked)

1. **Reliability of the demo path.** A narrow, working slice beats a broad, broken one.
2. **Truthfulness.** No fabricated tests, deployments or citations.
3. **Parallel throughput.** Independent work should not wait.
4. **Safety.** Irreversible actions require explicit approval.
5. **Portability.** Node 20+, no dependencies, Windows-first.

## 3. Components

| Component | Responsibility | Owner |
| --- | --- | --- |
| `opencode.jsonc` | Default agent, agent permissions, global safety rules | Maintainer |
| `.opencode/agents/*.md` | Agent identity and system prompts | Maintainer |
| `.opencode/skills/*/SKILL.md` | Reusable procedures loaded on demand | Maintainer |
| `.opencode/commands/*.md` | Slash-command entry points | Maintainer |
| `src/stages.mjs` | Canonical stages, tasks, DAG, owners, scopes, acceptance | Maintainer |
| `src/state.mjs` | Leases, readiness, batching, escalation, persistence | Maintainer |
| `src/scaffold.mjs` | Project initialization and memory templates | Maintainer |
| `src/validate.mjs` | Structural + secret validation | Maintainer |
| `src/doctor.mjs` | Environment checks | Maintainer |
| `src/benchmark.mjs` | Real benchmark execution and reporting | Maintainer |
| `src/cli.mjs` / `bin/hackforge.mjs` | Command dispatch | Maintainer |
| `.hackforge/state.json` | Runtime delivery board | Generated project |

## 4. Data flow — successful task

```text
user: /hackforge <problem>
  -> scaffoldProject() writes memory + state
  -> orchestrator reads state and runs `hackforge next --json`
  -> state.readyTasks() returns dependency-safe, scope-disjoint batches
  -> orchestrator claims each task on behalf of its owner
  -> OpenCode launches the owner subagent with a self-contained brief
  -> subagent writes only inside its lease scope
  -> orchestrator verifies files/commands against acceptance criteria
  -> `hackforge complete <id> --agent <owner> --evidence "<observed>"`
  -> state.completeTask() records evidence, releases lease, refreshes stages
  -> next batch becomes ready
```

## 5. Data flow — failure and repair

```text
QA reports a real failing command
  -> orchestrator passes exact output to debugging-engineer
  -> debugger reproduces, root-causes, patches minimally, adds regression test
  -> QA re-runs the suite
  -> if still failing, repeat up to 3 attempts
  -> attempt 3 failure marks the task `blocked`
  -> orchestrator escalates with causes, attempted fixes and options
```

No failure is converted into a success by editing the test, skipping it or increasing a timeout.

## 6. Scheduling and file-scope leases

A task is claimable only when:

1. its status is `pending` (not completed, skipped or blocked),
2. `attempts < maxAttempts`,
3. it has no live lease,
4. all dependencies are `completed` or `skipped`,
5. its declared write scopes do not intersect any active lease's scopes.

Scopes are normalized to forward-slash relative paths. A trailing slash means a directory subtree. A glob ending in `/**` is treated conservatively as that subtree. Two scopes conflict if they are equal, nested, or intersect through a directory prefix.

`readyTasks()` performs a greedy batch assignment: it walks ready tasks in natural numeric order and places a task in the first batch where it does not conflict with an already-placed task. This makes parallel lanes explicit and reproducible.

The orchestrator may override a task's default scope at claim time with `--scope` when the real project layout differs. The lease stores the effective scopes, so later claims conflict-check against reality, not the template.

### Why not worktrees by default?

Disjoint file scopes make most parallel work safe without the cost of duplicating a repository per agent. Worktrees remain appropriate for risky experimental branches; OpenCode supports them via `--worktree`, and the orchestrator can use one when a task genuinely needs repository isolation. The default is cheaper and keeps the demo path in one runnable tree.

## 7. Trust boundaries and secrets

- The browser is untrusted. No secret or privileged call may live in client code.
- The generated application's server is the only holder of provider keys.
- HACKFORGE itself reads environment variable names from `.env.example`, never values.
- `opencode.jsonc` denies reading/editing `.env`, `.pem`, `.key` and `secrets/` paths.
- The validation scanner checks tracked text for private keys and common API token formats.
- CI never receives secrets in plain text; the deployment engineer documents secret names and asks the user to set values in the host or CI store.

## 8. Failure modes and fallbacks

| Failure | Detection | Fallback |
| --- | --- | --- |
| OpenCode CLI missing | `hackforge doctor`, benchmark preflight | Print exact path requirement; stop |
| Model/agent launch fails | Non-zero exit, no events | Preserve raw log; report; do not mark tasks complete |
| No ready tasks | `hackforge next` empty | Inspect dependencies, leases, escalations |
| Overlapping scopes | Claim rejected with `file-conflict` | Wait, narrow scope, or serialize |
| Lease expires | Timestamp check on next claim | Task returns to `pending` |
| 3 failed attempts | Attempt counter | Task `blocked`; orchestrator escalation |
| External API down | Adapter timeout | Typed error + label fallback; never hang |
| Deployment unverified | HTTP check fails | Roll back or verify local fallback |
| Provider usage not reported | Event parsing yields null | Record `—`, never estimate |

## 9. Deployment topology

HACKFORGE itself is a local CLI plus Markdown configuration. A container is provided for CI/reproducibility:

```text
+-----------------------+
| Docker container      |
| Node 20-alpine        |
| non-root user         |
| /workspace mount      |
| entrypoint: hackforge |
+-----------------------+
```

Generated products choose their own host. The deployment engineer evaluates static/full-stack/container needs against free tiers, cold starts, database availability, and rollback. Production deployment always requires approval.

## 10. Contracts

- Delivery plan: `src/stages.mjs`
- Runtime API: `hackforge` CLI in `src/cli.mjs`
- State schema: `.hackforge/state.json` (`schemaVersion: 1`)
- Validation: `src/validate.mjs`
- Agent configuration: `opencode.jsonc`

## 11. First scaling bottleneck

The state file is a single JSON document and claims are not lock-serialized across processes. Two orchestrators operating on the same project could race. The intended usage is one orchestrator per project. If concurrent orchestrators are ever needed, add a lockfile around `claim`/`complete` and move state to an append-only log.

## 12. Decisions

See [DECISIONS.md](DECISIONS.md) for the decision record.
