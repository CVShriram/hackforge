# HACKFORGE Decisions

Append-only. Each entry records the decision, alternatives and consequences.

---

## D-001 — Build on OpenCode V2 rather than a custom agent runtime

- **Decision:** Use OpenCode's agents, permissions, skills, commands and subagent tool as the runtime.
- **Alternatives:** LangGraph, CrewAI, a bespoke tool loop.
- **Why:** OpenCode already provides model access, tool execution, permissions and a desktop/TUI environment. Re-implementing that would add dependencies and reduce reliability.
- **Consequence:** HACKFORGE is portable only where OpenCode runs. The orchestration logic itself stays framework-independent.

## D-002 — Zero runtime dependencies

- **Decision:** Engine and CLI use only Node built-ins.
- **Alternatives:** Commander, Zod, YAML libraries, better-sqlite3.
- **Why:** Instant startup, no supply-chain risk, trivial CI. The configuration formats are small enough to parse safely with focused readers.
- **Consequence:** The JSONC and frontmatter readers support only the subset HACKFORGE uses. That is documented and tested.

## D-003 — Permissions in `opencode.jsonc`, not agent frontmatter

- **Decision:** Keep agent Markdown declarative and put permissions in one JSONC file.
- **Alternatives:** Per-agent frontmatter permissions.
- **Why:** One auditable place for safety rules; validation can reason across all agents; changing a global guard does not require editing 22 files.
- **Consequence:** Adding an agent requires two edits (prompt + config). Validation enforces both.

## D-004 — File-scope leases instead of branches by default

- **Decision:** Parallel agents may run only when declared write scopes are disjoint.
- **Alternatives:** One git worktree per agent; branch-per-task; sequential execution.
- **Why:** Worktrees add setup and merge cost. Most hackathon tasks touch disjoint directories. Leases give the safety benefit with less overhead.
- **Consequence:** Path-level conflicts are prevented, not semantic conflicts in the same directory. Review stages catch semantic issues. Worktrees remain available for risky experiments.

## D-005 — Evidence-gated completion

- **Decision:** `complete` requires a non-empty evidence string; test reports must contain real output.
- **Alternatives:** Status-only completion; trusting the agent's summary.
- **Why:** The most common failure mode in autonomous systems is confidently reporting success without proof.
- **Consequence:** Agents must run commands and inspect files. The orchestrator still verifies artifacts; evidence is auditable but not self-verifying.

## D-006 — 21 specialists instead of the stated 20

- **Decision:** Implement every named role from the brief (21) rather than dropping one to hit the number 20.
- **Alternatives:** Merge two roles (for example frontend-architect into backend-architect); drop a discipline.
- **Why:** Each named role has a distinct responsibility in the delivery graph. Dropping one would weaken coverage for a cosmetic count.
- **Consequence:** The repository honestly states 1 orchestrator + 21 specialists = 22 agents.

## D-007 — Plan and full benchmark profiles

- **Decision:** `plan` stops after S1–S3; `full` runs all 11 stages and is opt-in.
- **Alternatives:** One expensive benchmark; simulated benchmarks.
- **Why:** Planning can be measured cheaply and repeatedly. Full builds are expensive and slow; forcing them would discourage honest benchmarking.
- **Consequence:** MVP time is `null` for plan runs. That is labelled, not estimated.

## D-008 — No fabricating test, benchmark or deployment results

- **Decision:** Unmeasured values are `null` or `—`; unverified claims are tagged `UNVERIFIED`.
- **Alternatives:** Estimate plausible numbers for the README.
- **Why:** The project's credibility depends on being trustworthy. Fabricated numbers are detectable and unethical.
- **Consequence:** Some tables look sparse until real runs happen. That is the correct tradeoff.

## D-009 — Global default agent is opt-in

- **Decision:** The installer supports `--set-default` but does not enable it silently.
- **Alternatives:** Always set `hackforge` as the default.
- **Why:** Users may rely on another default agent. Silently changing it is intrusive.
- **Consequence:** Users who want the full autonomous experience pass `--set-default` or use `/hackforge`.

## D-010 — Windows-first, cross-platform

- **Decision:** Test on Windows PowerShell, support macOS/Linux, avoid shell-specific logic in the engine.
- **Alternatives:** Bash-only scripts.
- **Why:** The development environment is Windows; hackathon teams are mixed.
- **Consequence:** Installers are provided in both `.mjs` and `.ps1` forms. Process spawning avoids a shell.

## D-011 — Sandbox benchmarks inside the repository

- **Decision:** Benchmark sandboxes live under `.hackforge/bench/` inside the repo.
- **Alternatives:** System temp directory.
- **Why:** OpenCode discovers `.opencode` configuration from the workspace upward. A nested sandbox inherits the HACKFORGE agents without copying configuration.
- **Consequence:** Sandboxes are gitignored and can grow; they are cleaned manually.
