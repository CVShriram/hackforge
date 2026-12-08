# Benchmark results

Each run creates a folder `<run-id>/` here containing:

- `results.json` — machine-readable summary (times, exit codes, launches, usage),
- `SUMMARY.md` — human-readable table.

These files are produced by `node bin/hackforge.mjs bench`. They are committed deliberately, not automatically, because they may embed model output. Raw JSONL event logs live under `.hackforge/bench/` and are gitignored.

No run has been committed in this checkout yet. See [`../BENCHMARK_RESULTS.md`](../BENCHMARK_RESULTS.md) for the current status and instructions.

## Committing a run

```powershell
node bin/hackforge.mjs bench --profile plan
git add benchmarks/results/<run-id>
git commit -m "docs(bench): record plan benchmark run"
```

Keep the run ID in the commit so the numbers can be traced to a specific environment.
