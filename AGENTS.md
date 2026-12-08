# HACKFORGE repository instructions

HACKFORGE is an autonomous multi-agent software engineering platform for hackathons, built on OpenCode V2. The repository ships:

- 1 orchestrator + 21 specialist agents in `.opencode/agents/`
- 11 reusable skills in `.opencode/skills/`
- 7 slash commands in `.opencode/commands/`
- A zero-dependency Node.js CLI (`hackforge`) that enforces the 11-stage DAG, leases, state and benchmarks
- Project-memory templates in `templates/project/`

## Local commands

```powershell
node --test "test/*.test.mjs"  # unit tests (Node 20+)
node bin/hackforge.mjs validate # validate agents, skills, commands, permissions, secrets
node bin/hackforge.mjs doctor   # check Node, Git and the OpenCode CLI
node bin/hackforge.mjs bench --profile plan
npm run check                   # tests + validation
```

## Change rules

- Keep the agent count aligned with `src/stages.mjs`: `AGENT_ROLES` is the source of truth.
- Every agent Markdown file must keep the sections: Role, Responsibilities, Inputs, Outputs, Collaboration, Error handling, Verification.
- Permissions live in `opencode.jsonc`, not in Markdown frontmatter.
- Specialists must deny nested subagents. Only `hackforge` may launch specialists.
- Any new task must have an owner in `AGENT_ROLES`, a write scope, outputs and an acceptance gate.
- Any new task must be added to the DAG and covered by a test.
- Do not weaken the global safety rules (force-push deny, `.env` deny, deployment asks).
- Never commit secrets. Use `.env.example` for names only.
- Update `README.md`, `docs/`, and `RESUME.md` when behaviour or counts change.
- Benchmark results must come from a real run. Never edit `benchmarks/results/` by hand.
- Prefer Node built-ins; keep runtime dependencies at zero unless there is a strong reason.

## Commit style

Use imperative, scoped commits, for example:

```text
feat(agents): add judge simulator with weighted rubric
fix(state): prevent overlapping leases during parallel claims
docs(bench): record real plan benchmark run
test(cli): cover scaffold refusal without --force
```

## Working on the orchestration system

1. Read `src/stages.mjs` and `src/state.mjs` before changing scheduling.
2. Run `node --test "test/*.test.mjs"` after every change.
3. Run `node bin/hackforge.mjs validate` after editing agents, skills, commands or config.
4. Test a live orchestration with `npm run live-test` when changing agent prompts or permissions.

