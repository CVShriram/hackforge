# HACKFORGE — Benchmark Results

This file records **real** benchmark runs of the HACKFORGE orchestrator. Every number here comes from an observed run. A dash (`—`) or `null` means the value was not measured. Nothing on this page is estimated.

> **Status:** one real `plan` run has been recorded (2026-12-08) on Windows with OpenCode 2.3.2 and the free `opencode/big-pickle` model. It is a smoke test, not a stable benchmark: one problem hit the 20-minute timeout while still progressing, and the other two stopped when the provider's free-usage limit returned HTTP 429. No `full` run has been recorded yet.

---

## How the benchmark works

```powershell
node bin/hackforge.mjs bench --profile plan
```

Two profiles exist:

| Profile | Scope | Default timeout | What it measures |
| --- | --- | --- | --- |
| `plan` | Stages S1–S3 | 20 min / problem | planning speed, plan completion, specialist launches, token use |
| `full` | All 11 stages | 60 min / problem | end-to-end MVP production, test/review/deploy stages |

For each problem the harness:

1. creates a sandbox under `.hackforge/bench/<run-id>/`,
2. runs the real OpenCode CLI with the `hackforge` agent,
3. streams the JSON event log to disk (gitignored),
4. reads `.hackforge/state.json` from the sandbox,
5. records wall-clock time, exit code, plan/MVP completion, task counts, detected specialist launches and provider-reported usage.

Raw logs are **not** committed because they contain model output and may be large. The machine-readable summary is written to `benchmarks/results/<run-id>/results.json` and can be committed selectively.

---

## Problems

| ID | Title | Primary focus |
| --- | --- | --- |
| `campus-lost-and-found` | Campus Lost & Found | consumer UX, AI matching, privacy |
| `clinic-waitlist` | Clinic Waitlist | operations, fairness, fallback behaviour |
| `accessible-transit` | Accessible Transit Planner | third-party APIs, accessibility, civic impact |

The problems are deliberately different so the benchmark exercises different planning paths: a consumer product with AI, an operations tool with constraints, and an integration-heavy civic tool.

---

## Recorded runs

<!-- BENCHMARK:RUNS:START -->
### Run `2026-12-08T16-58-54-463Z-plan`

- **Date:** 2026-12-08
- **Machine:** Windows, Node v24.20.0, OpenCode 2.3.2
- **Model:** `opencode/big-pickle` (free tier)
- **Profile:** `plan` (S1–S3)
- **Per-problem timeout:** 20 minutes
- **Recorded in:** `benchmarks/results/2026-12-08T16-58-54-463Z-plan/`

| Problem | Time (s) | Plan complete | MVP complete | Tasks done | Launches | Tokens | Cost | Exit |
| --- | ---: | --- | --- | ---: | --- | ---: | ---: | ---: |
| Accessible Transit Planner | 1200.1 | no | no | 5/34 | researcher, problem-analyst, judge-simulator, innovation-agent, product-manager | 110303 | 0 | timeout |
| Campus Lost & Found | 447.2 | no | no | 1/34 | problem-analyst, researcher | 42941 | 0 | 1 |
| Clinic Waitlist Optimizer | 2.3 | no | no | 0/34 | none detected | — | — | 1 |

**What actually happened (from the raw event logs):**

- **Accessible Transit Planner** progressed through S1 into S2 (5/34 tasks, five different specialists launched) and was still working when the 20-minute cap terminated it. Recorded as `timedOut: true`; not counted as a success.
- **Campus Lost & Found** completed task 1.1 with evidence, launched `problem-analyst` and `researcher`, then stopped at 447s when the provider returned `FreeUsageLimitError` (HTTP 429).
- **Clinic Waitlist Optimizer** hit the same provider free-usage limit immediately (2.3s), before any task or subagent.

These are quota and time limits, not fabricated passes. A stronger run needs a paid/credentialed provider and a longer budget; rerun with `HACKFORGE_MODEL` pointing at that model.
<!-- BENCHMARK:RUNS:END -->

---

## Known caveats

- **A single run is not a benchmark.** Model, provider load and prompt length all vary. Treat these as smoke tests, not statistically meaningful measurements.
- **Plan time is not build time.** The `plan` profile stops before implementation, so `MVP complete` is always `no`/`—` for it. That is intentional; it is not a failure.
- **Token and cost fields depend on the provider.** If the provider does not report usage, the field is `null`, never inferred.
- **Sandboxes are local and gitignored.** Reproducing a run requires the same OpenCode version, model and network access.
- **Some runs are expected to time out.** A timeout is recorded honestly with `timedOut: true` and does not mark tasks complete.

---

## Reproducing

```powershell
# prerequisites
node --version                     # 20+
node bin/hackforge.mjs doctor      # confirms the OpenCode CLI

# one problem, cheap profile
node bin/hackforge.mjs bench --profile plan --problems campus-lost-and-found --timeout 20

# all problems, plan profile
node bin/hackforge.mjs bench --profile plan

# full build (expensive; run deliberately)
node bin/hackforge.mjs bench --profile full --timeout 60
```

Set `HACKFORGE_MODEL` to pin a model for a comparable run:

```powershell
$env:HACKFORGE_MODEL = "provider/model"
```

The generated report lives at `benchmarks/results/<run-id>/SUMMARY.md`.
