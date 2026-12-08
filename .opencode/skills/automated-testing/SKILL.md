---
name: Automated Testing
description: Design and run deterministic tests mapped to acceptance criteria, then publish real counts and verbatim failures.
---

# Automated Testing

Use this after the walking skeleton works and before deployment.

## Inputs

- Acceptance criteria and API contracts.
- Run/build commands and test framework.
- Seed data and environment requirements.

## Workflow

1. **Write the test plan.** Map every acceptance criterion to unit, integration, API or E2E. Mark demo-critical paths.
2. **Choose the smallest toolchain.** Use the framework already in the repo; otherwise Node's built-in test runner or Vitest. Add Playwright only for the demo path.
3. **Create deterministic fixtures.** Reset the database, freeze time where needed, use synthetic data, avoid production APIs.
4. **Write tests in priority order:**
   - demo path end to end
   - API contract + validation + authz
   - core business logic
   - failure paths (timeout, 4xx, empty)
5. **Make tests fail for a reason.** Assert user-visible behaviour and status codes, not implementation details.
6. **Add stable selectors** (`data-testid`) for E2E; avoid brittle CSS/XPath.
7. **Run from a clean shell.** Capture command, timestamp, environment, counts and duration.
8. **Publish the truth** in `TEST_REPORT.md`, including failures and unresolved bugs.
9. **Automate in CI** with the same command used locally.

## Minimum suite for a hackathon MVP

- [ ] Health endpoint returns 200.
- [ ] Happy-path API call returns the contracted shape.
- [ ] Invalid input returns the contracted 4xx.
- [ ] Authz denial returns 401/403 (if auth exists).
- [ ] Core transformation/business rule unit test.
- [ ] End-to-end demo path (create → process → visible result).
- [ ] External-provider failure produces a handled fallback.

## Verification

- [ ] One documented command runs the suite.
- [ ] No test depends on order, wall-clock time or the internet.
- [ ] Counts in the report match the terminal output.
- [ ] Failures include expected vs actual and location.
- [ ] Demo-critical criteria have at least one test.
- [ ] A deliberately broken assertion makes the suite fail (test the test).
- [ ] CI uses the same command.

## Anti-patterns

- Writing tests that assert mocks were called and nothing else.
- Retrying flaky tests until green.
- Skipping the only test that covers the demo.
- Copying an old report without re-running.
- Claiming "all tests pass" with no output.
