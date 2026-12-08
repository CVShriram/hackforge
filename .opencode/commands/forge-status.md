---
description: Show HACKFORGE stage progress, active leases, escalations and the next parallel batch.
agent: hackforge
---

Report HACKFORGE status without changing any project files.

1. Run `hackforge status` and `hackforge next --json`.
2. Summarize: current stage, completed/total tasks, active leases, blocked tasks, conflicts, and the next dependency-safe parallel batch.
3. If something is blocked, state the exact blocking chain and the smallest decision or credential needed from the user.
4. Do not start new work unless $ARGUMENTS explicitly asks you to continue.

Extra context: $ARGUMENTS
