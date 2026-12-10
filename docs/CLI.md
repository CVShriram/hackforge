# HACKFORGE CLI Reference

The CLI is the only supported way to mutate `.hackforge/state.json`. It uses Node built-ins and has no install step beyond Node 20+.

```text
node bin/hackforge.mjs <command> [options]
```

If installed globally, replace `node bin/hackforge.mjs` with `hackforge`.

---

## `init`

```powershell
hackforge init [dir] --problem "<statement>" [--name <name>] [--force]
```

Creates the workspace, the nine memory documents, `AGENTS.md`, `.gitignore` (if absent), `.hackforge/state.json` and the working directories.

- `--problem` is required. HACKFORGE will not invent the brief.
- `--name` defaults to the directory name.
- `--force` resets state and overwrites memory files. Without it, an initialized directory is refused.
- An existing `AGENTS.md` is preserved and the HACKFORGE block is appended once.

Exit code is `0` on success.

---

## `status`

```powershell
hackforge status [--dir <dir>] [--json]
```

Shows project name, problem, progress, stage board, active leases, escalations, conflicts, the next parallel batches and the tail of the history log.

`--json` returns:

```json
{
  "project": { "name": "...", "problem": "...", "root": "..." },
  "progress": { "total": 34, "completed": 2, "percent": 6, "stages": [] },
  "activeLeases": [{ "task": "1.1", "agent": "problem-analyst", "expiresAt": "...", "scope": [] }],
  "conflicts": [],
  "ready": [],
  "blocked": []
}
```

---

## `next`

```powershell
hackforge next [--dir <dir>] [--json]
```

Returns dependency-safe, file-conflict-free batches. Each task includes `id`, `title`, `owner`, `scope`, `outputs`, `acceptance`, `attempts` and `maxAttempts`.

If no task is ready, inspect leases, dependencies or escalations with `status`.

---

## `claim`

```powershell
hackforge claim <task-id> --agent <owner> [--ttl <minutes>] [--scope <path,...>]
```

Acquires a lease. The agent must be the task owner; the orchestrator claims on the owner's behalf.

Rejected when the task:

- is completed, skipped or blocked,
- has exhausted its attempts,
- has a live lease,
- has incomplete dependencies,
- has a write scope that overlaps an active lease.

Default lease is 45 minutes. `--scope` overrides the task's default scope with comma-separated paths and is what later conflict checks use.

---

## `renew` / `release`

```powershell
hackforge renew <task-id> --agent <owner> [--ttl <minutes>]
hackforge release <task-id> [--agent <owner>]
```

`renew` extends an active lease. `release` returns the task to `pending` without counting a failure. Use `release` when work is abandoned cleanly; use `fail` when the work is wrong.

---

## `complete`

```powershell
hackforge complete <task-id> --agent <owner> --evidence "<real result>"
```

Requires an active lease and non-empty evidence. Evidence should name the artifacts and the observed result, for example:

```text
docs/analysis/problem/PROBLEM_BRIEF.md written; includes 5 judging criteria mapped to demo checks; no placeholders.
```

Completion records the evidence, releases the lease, updates metrics and refreshes stages. It does not verify the artifact itself; the orchestrator must inspect first. This separation is deliberate: the harness cannot understand arbitrary artifacts, but every completion is auditable.

---

## `fail`

```powershell
hackforge fail <task-id> --agent <owner> --reason "<observed failure>"
```

Increments attempts, stores the reason, releases the lease and logs the event. On the third failure the task becomes `blocked` and `metrics.escalations` increments. A blocked task cannot be claimed until a human or the orchestrator resolves it.

The reason must describe what actually happened, not "it failed".

---

## `skip`

```powershell
hackforge skip <task-id> --reason "<why>" --force
```

Marks a task skipped and unblocks dependents. Requires `--force` because skipping hides work. The reason is stored as evidence and in history.

Use only for genuinely out-of-scope tasks, never to hide a failing demo path.

---

## `validate`

```powershell
hackforge validate [--dir <dir>] [--json]
```

Checks:

- the DAG is acyclic and every task is fully specified,
- all expected agents exist with correct mode and required prompt sections,
- all expected skills and commands exist and are well-formed,
- `opencode.jsonc` has `default_agent: "hackforge"`, permissions for every agent, no nested subagents, and no unsafe allow rules,
- the nine memory templates exist,
- no `.env` and no detectable secret patterns.

Exit code `1` when invalid.

---

## `doctor`

```powershell
hackforge doctor [--dir <dir>] [--json]
```

Checks Node 20+, Git, the OpenCode CLI (PATH, `OPENCODE_BIN`, or the desktop install) and its version, plus repository validation. Exit code `1` on failure.

---

## `bench`

```powershell
hackforge bench [--profile plan|full] [--problems a,b] [--timeout <minutes>] [--out <dir>]
```

Runs real OpenCode orchestrations against `benchmarks/problems/*.md`.

- `plan` (default): stops after S1–S3. Default timeout 20 minutes per problem.
- `full`: all 11 stages. Default timeout 60 minutes per problem.
- `--problems` selects one or more problem IDs (file name without `.md`).

Outputs `results.json` and `SUMMARY.md` under `benchmarks/results/<run-id>/`. Raw JSONL event logs are written under `.hackforge/bench/` and gitignored.

Every run passes `--model` because the background service has no default. The harness uses the first model from `opencode models`; set `HACKFORGE_MODEL` to pin one.

Only observed values are recorded. Missing usage data is `null`.

---

## Exit codes

| Code | Meaning |
| ---: | --- |
| 0 | Success |
| 1 | Validation, doctor or command failure |

Errors are printed as `HACKFORGE ERROR [CODE]` with a message. Unknown tasks, owner mismatches, dependency blocks, scope conflicts, missing evidence and exhausted leases are all distinct error codes.
