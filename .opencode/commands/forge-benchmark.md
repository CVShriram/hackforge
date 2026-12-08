---
description: Run HACKFORGE benchmarks on real problem statements and record observed timings, tasks, launches and usage.
agent: hackforge
---

Run the HACKFORGE benchmark harness.

$ARGUMENTS

Protocol:
1. Confirm the OpenCode CLI is available (`hackforge doctor`). If not, report the exact missing path and stop.
2. Run `hackforge bench --profile plan` by default. Use `--profile full` only when the user explicitly accepts the time and model cost.
3. Do not edit `benchmarks/results/` by hand. Every number must come from the harness's observed output.
4. After the run, summarize: duration, exit code, plan completion, tasks completed, detected subagent launches, token/cost observations (or "not reported"), and any timeout/errors.
5. If a run fails, report the failure honestly and preserve the raw log path. Do not rerun until the result looks good.

Never fabricate benchmark numbers or deployment success.
