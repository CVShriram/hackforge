# Contributing to HACKFORGE

Thanks for improving HACKFORGE. Keep changes small, tested and honest.

## Setup

```powershell
git clone https://github.com/<you>/hackforge.git
cd hackforge
node --version   # must be 20+
npm test
npm run validate
```

There are no runtime dependencies, so `npm install` is optional.

## Before you open a pull request

```powershell
npm run check
```

Also run `npm run validate` after editing agents, skills, commands or `opencode.jsonc`.

If you change agent prompts, permissions, scheduling or the CLI, run:

```powershell
npm run live-test
```

It launches the real orchestrator and verifies that a specialist is used and state is updated. Include the result in your PR description.

## Rules

- **No fabricated evidence.** Tests, benchmarks and deployments must be real. Mark unmeasured values `null`/`—`.
- **Keep the plan consistent.** `src/stages.mjs` is the source of truth. A new task needs an owner in `AGENT_ROLES`, a scope, outputs, acceptance criteria and a test.
- **Permissions are central.** Add new agents to `opencode.jsonc` and deny nested subagents.
- **No secrets.** Never commit `.env`, tokens or keys. Use `.env.example` for names only.
- **No new dependencies without a written reason** in `docs/DECISIONS.md`.
- **Preserve safety guards.** Do not weaken force-push denial, `.env` denial or deployment approval rules.
- **Match existing style.** ESM, Node built-ins, clear error messages, small functions.
- **Update docs** when behavior, counts or commands change: `README.md`, `docs/`, `AGENTS.md`, `RESUME.md`.

## Commit style

```text
feat(agents): add judge simulator with weighted rubric
fix(state): prevent overlapping leases during parallel claims
docs(bench): record real plan benchmark run
test(cli): cover scaffold refusal without --force
```

## Reporting bugs

Include:

- HACKFORGE version (`hackforge version`),
- Node and OpenCode versions (`hackforge doctor`),
- exact command and output,
- the relevant part of `.hackforge/state.json` (redact secrets),
- what you expected vs what happened.

Never paste real API keys. If a key leaked, rotate it before reporting.

## License

By contributing, you agree your work is licensed under the MIT License.
