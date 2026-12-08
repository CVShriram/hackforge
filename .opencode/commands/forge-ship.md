---
description: Run HACKFORGE stages S9–S11: security review, code review, CI/CD, deployment prep, verification and pitch.
agent: hackforge
---

Run the delivery stages for this engagement.

$ARGUMENTS

Protocol:
1. `hackforge status` and `hackforge next --json`.
2. Run `security-engineer` (9.1) and `code-reviewer` (9.2) in parallel on the same verified build.
3. Send blocking findings to `debugging-engineer` (9.3), then have `qa-engineer` re-run the relevant tests.
4. Run `devops-engineer` for CI and containerization (10.1, 10.2) in parallel where scopes are disjoint.
5. **Ask the user for explicit approval before any production deployment or irreversible action.**
6. Deploy with `deployment-engineer` (10.3), then verify the public URL, health check and full demo path (10.4). If deployment is blocked, verify and document the local fallback.
7. Produce the pitch (11.1), demo script (11.2), final README (11.3) from verified facts only.

Report the public URL (or why it is blocked), test status, security/review status, exact demo command and remaining limitations.
