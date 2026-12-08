---
name: Debugging
description: Reproduce, reduce, root-cause, fix minimally, add a regression test, and escalate after bounded attempts.
---

# Debugging

Use this for any failing test, runtime error, broken demo path or flaky behaviour.

## Inputs

- Exact failing command, stack trace or UI steps.
- Environment (OS, runtime, browser, commit, env var names).
- Recent diff and logs.

## Workflow

1. **Reproduce deterministically.** Run the smallest command that fails. Record expected vs actual. If you cannot reproduce, stop and gather environment evidence.
2. **Stabilize the variables.** Same commit, same data, same runtime. Disable caches or clear them.
3. **Reduce the case.** Remove unrelated code/input until the failure is one function or one request.
4. **Localize.** Use binary search (`git bisect`), logging, breakpoints or request tracing. Find the first point where reality diverges from expectation.
5. **State the root cause in one paragraph.** "X happens because Y assumes Z, but Z is false when W." If you cannot, you have not found it.
6. **Fix the cause, not the symptom.** Change the smallest amount of code. Do not disable tests, swallow errors, or add arbitrary sleeps.
7. **Add a regression test** that fails on the old code and passes on the fix.
8. **Run the relevant suite** plus the demo path. Check for collateral damage.
9. **Record** reproduction, cause, fix, before/after output, and prevention.
10. **Escalate** after 3 failed attempts with evidence and options.

## Triage table

| Symptom | First checks |
| --- | --- |
| 500 | server logs, stack trace, input validation, DB connection |
| Blank page | console error, network 404, route match, env var |
| CORS | origin allowlist, preflight, credentials |
| Auth failure | token expiry, cookie domain/SameSite, header casing |
| Timeout | provider status, timeout value, DNS, retry storm |
| Flaky test | shared state, time, random, network, test order |
| Works locally, fails deployed | env vars, build mode, filesystem, port, region |

## Verification

- [ ] Failure reproduced before the fix.
- [ ] Root cause stated with evidence.
- [ ] Regression test fails without the fix and passes with it.
- [ ] Relevant suite re-run; output included.
- [ ] `git diff` contains only intended changes.
- [ ] Demo path re-checked.
- [ ] Bug record updated with prevention note.

## Anti-patterns

- Changing several things at once.
- "Fixing" by increasing a timeout or adding a retry.
- Deleting or skipping the failing test.
- Assuming the bug is where the error is thrown.
- Endless trial-and-error without a hypothesis.
