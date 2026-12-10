# Testing HACKFORGE

HACKFORGE is verified at four levels: unit tests, structural validation, environment checks, and a live orchestration test.

## 1. Unit and integration tests

```powershell
npm test
```

Uses Node's built-in test runner. No dependencies.

Covered:

- DAG validity, unique IDs, ownership, scopes, acceptance gates, topological batching, cycle detection.
- Parallel-lane assertions (problem analysis + research start together; review lanes run together; backend and frontend have no dependency on each other).
- State transitions: initial readiness, ownership enforcement, dependency blocking, disjoint-scope parallel claims, overlap rejection, evidence-required completion, expired-lease recovery, 3-attempt escalation, renew/release, forced skip, atomic persistence/reload.
- Scope normalization and overlap logic, including Windows paths and globs.
- Frontmatter and JSONC parsing (including URL-safe comment stripping).
- Scaffold creation, refusal without `--force`, and single-append `AGENTS.md` behavior.
- Validation and secret scanning.
- CLI dispatch and exit codes.

## 2. Structural validation

```powershell
npm run validate
```

Verifies the shipped configuration, not just the code:

- 11 stages and 34 tasks form a valid DAG.
- 22 agent files exist with `description`, correct `mode`, sufficient length and all required sections.
- 11 skills and 7 commands exist and are well-formed.
- `opencode.jsonc` sets `default_agent: "hackforge"`, configures every agent, denies nested subagents, and contains no unsafe allow rules.
- The nine project-memory templates exist.
- No `.env` file and no detectable secrets.

This must pass before publishing.

## 3. Environment check

```powershell
npm run doctor
```

Checks Node 20+, Git, the OpenCode CLI and its version, and runs validation.

## 4. Live orchestration test

```powershell
npm run live-test
```

This is the test that proves HACKFORGE is an agent system, not a folder of configuration.

What it does:

1. Creates a sandbox under `.hackforge/live-test/<run-id>/`.
2. Scaffolds the workspace and state.
3. Creates a `hackforge` shim and prepends it to `PATH`.
4. Runs the real OpenCode CLI:

   ```text
   opencode run --agent hackforge --model <provider/model> --format json --auto "<live-test prompt>"
   ```

   with `cwd` set to the sandbox (so the repository's `.opencode` config is discovered). The model is the first one reported by `opencode models`, unless `HACKFORGE_MODEL` is set.
5. Captures the JSONL event stream to `.hackforge/live-test/<run-id>/events.jsonl`.
6. Asserts:
   - at least one expected specialist launch appears in the event stream,
   - `.hackforge/state.json` exists and at least one task was completed with evidence,
   - the process exited successfully (or reports the exact failure if not).
7. Writes `result.json` and prints a pass/fail report.

### Recorded live run (2026-12-08)

| Check | Observed |
| --- | --- |
| OpenCode exited successfully | exit `0`, 149.7s |
| Specialist launched | `problem-analyst` (detected in the JSON event stream) |
| State file exists | yes, `.hackforge/state.json` in the sandbox |
| Task completed with evidence | `1.1` — `docs/analysis/problem/PROBLEM_BRIEF.md` written and verified (10,864 bytes, 111 lines) |

The generated brief used explicit `[FACT]` / `[ASSUMPTION]` tags and stated that no research dossier existed yet, so it did not invent market statistics. That is the behaviour the orchestrator is supposed to enforce.

If the CLI or model is unavailable, the test fails with the exact reason. It does not silently skip.

### Cost and time

The live test makes real model calls. Keep the prompt minimal. A reasonable default timeout is 10 minutes. Set `HACKFORGE_LIVE_TIMEOUT_MINUTES` to override.

### Model selection

A scripted OpenCode run needs an explicit model; without one it waits indefinitely. HACKFORGE resolves the first model returned by `opencode models` and passes it with `--model`. To pin a model, set `HACKFORGE_MODEL`:

```powershell
$env:HACKFORGE_MODEL = "opencode/big-pickle"
npm run live-test
```

## 5. Full check

```powershell
npm run check
```

Runs unit tests + validation. Use this before every commit. Run `npm run live-test` when changing agent prompts, permissions, scheduling, or the CLI.

## 6. Continuous integration

`.github/workflows/ci.yml` runs on every push and pull request across Node 20/22/24:

- install with a clean environment,
- `npm test`,
- `npm run validate` (which includes the secret scan).

The live test and `npm run doctor` are excluded from default CI because they require a local OpenCode installation and model credentials and incur cost. Run them locally or in a credentialed nightly job.

## What is deliberately not tested

- The quality of model-generated product code. That is evaluated by the benchmark harness and by each generated project's own tests.
- Real third-party API contracts. Those are the generated project's responsibility and must be verified with real credentials.
- Production deployments. Those require human approval and are verified by the deployment engineer.
