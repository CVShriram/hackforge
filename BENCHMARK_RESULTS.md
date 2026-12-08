# HACKFORGE — Benchmark Results

This file records **real** benchmark runs of the HACKFORGE orchestrator. Every number here comes from an observed run. A dash (`—`) or `null` means the value was not measured. Nothing on this page is estimated.

> **Status:** the harness is implemented and unit-tested. Populated result tables are added only after an actual run on a machine with the OpenCode CLI and a configured model. If the table below is empty, no run has been recorded in this checkout yet.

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
No benchmark run has been recorded in this checkout yet. Run `node bin/hackforge.mjs bench --profile plan` and append the generated `SUMMARY.md` table below with the date, machine and model used.

### Run template (fill only from observed data)

| Problem | Profile | Date | Model | Time (s) | Plan complete | MVP complete | Tasks done | Launches | Tokens | Cost | Exit |
| --- | --- | --- | --- | ---: | --- | --- | ---: | --- | ---: | ---: | ---: |
| — | — | — | — | — | — | — | — | — | — | — | — |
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
