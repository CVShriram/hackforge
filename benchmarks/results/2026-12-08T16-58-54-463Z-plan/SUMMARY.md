# HACKFORGE benchmark — 2026-12-08T16-58-54-463Z-plan

Profile: **plan** — Stages S1–S3: problem intelligence, research/idea selection, MVP definition.

> Generated from observed runs only. `—` means not measured.

| Problem | Time (s) | Plan complete | MVP complete | Tasks done | Launches | Tokens | Cost | Exit |
| --- | ---: | --- | --- | ---: | --- | ---: | ---: | ---: |
| Accessible Transit Planner | 1200.1 | no | no | 5/34 | researcher, problem-analyst, judge-simulator, innovation-agent, product-manager | 110303 | 0 | — |
| Campus Lost & Found | 447.2 | no | no | 1/34 | problem-analyst, researcher | 42941 | 0 | 1 |
| Clinic Waitlist Optimizer | 2.3 | no | no | 0/34 | none detected | — | — | 1 |

## Notes

### Accessible Transit Planner

- Raw log: `.hackforge/bench/2026-12-08T16-58-54-463Z-plan/accessible-transit.jsonl`
- Run hit the timeout and was terminated.
- OpenCode exited with code null.
- MVP time is intentionally null: the plan profile stops before implementation.

### Campus Lost & Found

- Raw log: `.hackforge/bench/2026-12-08T16-58-54-463Z-plan/campus-lost-and-found.jsonl`
- OpenCode exited with code 1.
- MVP time is intentionally null: the plan profile stops before implementation.

### Clinic Waitlist Optimizer

- Raw log: `.hackforge/bench/2026-12-08T16-58-54-463Z-plan/clinic-waitlist.jsonl`
- OpenCode exited with code 1.
- No subagent launch was detected in the JSON event stream.
- MVP time is intentionally null: the plan profile stops before implementation.

## Caveat

Every value in this file comes from an observed run. null means not measured. Raw event logs are stored under .hackforge/bench (gitignored) on the machine that ran the benchmark.
