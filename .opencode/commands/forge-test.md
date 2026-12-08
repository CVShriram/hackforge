---
description: Run HACKFORGE stages S7–S8: test strategy, automated tests, real test execution, debugging and regression.
agent: hackforge
---

Run the quality loop for this engagement.

$ARGUMENTS

Protocol:
1. `hackforge status`; complete any missing S7 tasks.
2. `qa-engineer` writes the test plan (7.1), implements tests (7.2), then runs them for real (7.3) and publishes `TEST_REPORT.md` with the command, environment, counts and verbatim failures.
3. For each P0/P1 failure, launch `debugging-engineer` (8.1) with the exact failing output. Require reproduction, root cause, minimal fix and a regression test.
4. Re-run `qa-engineer` regression (8.2). Keep the loop going until the demo path is green or the 3-attempt limit is reached.
5. If a task escalates, stop and report the root causes, attempted fixes and options. Do not hide failures or weaken tests.

Never report "all tests pass" without a real command and observed counts.
