# HACKFORGE Benchmarks

Benchmarks exist to keep claims honest. Every number in `benchmarks/results/` comes from a real `hackforge bench` run against a real OpenCode model.

## Problem set

| ID | Problem | Focus |
| --- | --- | --- |
| `campus-lost-and-found` | Campus lost & found with photo-based matching | Consumer UX, AI matching, seeded demo |
| `clinic-waitlist` | Clinic waitlist optimizer with fair ranking | Ops workflow, fairness, privacy, fallback |
| `accessible-transit` | Accessible transit planner | Data/API integration, accessibility, civic impact |

## Profiles

### `plan` (default)

Runs stages S1–S3: problem intelligence, research + idea selection, MVP definition. Measures:

- wall-clock time
- whether all S1–S3 tasks reached `completed`
- completed task count
- detected specialist launches
- token/cost values reported by the model/event stream (or `null`)

MVP time is intentionally `null` because the profile stops before implementation.

### `full`

Runs all 11 stages. Intended for a deliberate, budgeted evaluation. It can take a long time and consume significant model usage. Results are only recorded when the run actually happens.

## What is measured

| Metric | Source |
| --- | --- |
| Time to generate a plan | observed wall clock until S1–S3 complete |
| Time to working MVP | observed wall clock when S5–S6 complete (`full` only) |
| Completed tasks | `.hackforge/state.json` |
| Test pass rate | `TEST_REPORT.md` from the generated project (not auto-parsed yet) |
| Unresolved bugs | `TEST_REPORT.md` / blocked tasks |
| Model usage / cost | JSON event stream, when the provider reports it |
| Deployment success | `docs/deployment/VERIFICATION.md` (manual verification) |

Unmeasured values are `null`, never estimated.

## Running

```powershell
# One problem
node bin/hackforge.mjs bench --profile plan --problems campus-lost-and-found

# All three problems
node bin/hackforge.mjs bench --profile plan

# Longer full build (explicitly accept the cost/time)
node bin/hackforge.mjs bench --profile full --timeout 90
```

Results are written to `benchmarks/results/<run-id>/results.json` and `SUMMARY.md`. Raw JSONL event logs stay under `.hackforge/bench/` and are gitignored because they contain full prompts and model output.

Each run passes an explicit model. By default the harness uses the first model reported by `opencode models`; set `HACKFORGE_MODEL` to pin one:

```powershell
$env:HACKFORGE_MODEL = "opencode/big-pickle"
node bin/hackforge.mjs bench --profile plan
```

## Limitations

- Model behaviour varies between runs; a single run is not a stable benchmark.
- Token/cost reporting depends on the provider and event schema.
- The harness does not yet auto-run the generated project's tests; test pass rate is read from the generated `TEST_REPORT.md`.
- Benchmarks run inside a sandbox under `.hackforge/bench/` and inherit the HACKFORGE repo configuration.
- A timeout is a failed run, not a success with a long duration.

## Recorded results

See [`results/`](results/) and [`../BENCHMARK_RESULTS.md`](../BENCHMARK_RESULTS.md).
