#!/usr/bin/env node
/**
 * Live proof that HACKFORGE is an agent system, not just configuration.
 *
 * Runs the real OpenCode CLI with the `hackforge` orchestrator, then asserts:
 *   - at least one specialist subagent was actually launched,
 *   - the orchestrator updated .hackforge/state.json and completed a task
 *     with evidence.
 *
 * Usage:
 *   node scripts/live-check.mjs [--timeout 10] [--problem "..."]
 */
import path from "node:path";
import { existsSync } from "node:fs";
import { appendFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ensureDir, slugify, timestamp, writeJsonAtomic, writeText } from "../src/lib/fsutil.mjs";
import { findAgentLaunches, locateOpenCode, nestedEnv, parseEvents, resolveModel, run, versionOf } from "../src/lib/process.mjs";
import { scaffoldProject } from "../src/scaffold.mjs";
import { loadState, statePath } from "../src/state.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULT_PROBLEM =
  "Students and staff at a large campus constantly lose personal items. Build a simple lost-and-found app where a person can report an item and the system suggests plausible matches.";

const argv = process.argv.slice(2);
const flags = {};
for (let i = 0; i < argv.length; i += 1) {
  if (!argv[i].startsWith("--")) continue;
  const key = argv[i].slice(2);
  if (argv[i + 1] && !argv[i + 1].startsWith("--")) {
    flags[key] = argv[i + 1];
    i += 1;
  } else {
    flags[key] = true;
  }
}

const timeoutMinutes = Number(flags.timeout || process.env.HACKFORGE_LIVE_TIMEOUT_MINUTES || 10);
const problem = flags.problem && flags.problem !== true ? String(flags.problem) : DEFAULT_PROBLEM;
const runId = `${timestamp().replace(/[:.]/g, "-")}-${slugify(problem).slice(0, 30)}`;
const workDir = path.join(ROOT, ".hackforge", "live-test", runId);
const sandbox = path.join(workDir, "project");
const eventsFile = path.join(workDir, "events.jsonl");
const resultFile = path.join(workDir, "result.json");

main().catch((error) => {
  console.error(`\nLIVE TEST ERROR\n${error?.stack || error}\n`);
  process.exitCode = 1;
});

async function main() {
  console.log("\nHACKFORGE live test");
  console.log(`Repository: ${ROOT}`);
  console.log(`Sandbox:    ${sandbox}`);
  console.log(`Timeout:    ${timeoutMinutes} minute(s)\n`);

  const opencode = locateOpenCode();
  if (!opencode.command) {
    const result = {
      ok: false,
      reason: "OpenCode CLI not found. Set OPENCODE_BIN or install OpenCode V2.",
      runId,
      startedAt: timestamp(),
    };
    await writeJsonAtomic(resultFile, result);
    console.error(`[FAIL] ${result.reason}`);
    process.exitCode = 1;
    return;
  }
  const version = versionOf(opencode.command);
  console.log(`OpenCode:   ${opencode.command}${version ? ` (v${version})` : ""}\n`);

  const model = resolveModel(opencode.command);
  if (!model) {
    console.log("Warning: no model could be resolved. Set HACKFORGE_MODEL (for example opencode/big-pickle).");
  }

  await ensureDir(workDir);
  await scaffoldProject(sandbox, { problem, name: "live-test" });
  const shimDir = await ensureShim();
  const prompt = buildPrompt(problem);

  const args = [
    "run",
    "--agent", "hackforge",
    "--format", "json",
    "--auto",
    "--title", `HACKFORGE live test ${runId}`,
  ];
  if (model) args.push("--model", model);
  args.push(prompt);

  console.log("Launching the real orchestrator...\n");
  const started = Date.now();
  const result = await run(opencode.command, args, {
    cwd: sandbox,
    timeoutMs: timeoutMinutes * 60_000,
    env: nestedEnv({
      PATH: `${shimDir}${path.delimiter}${process.env.PATH}`,
      HACKFORGE_LIVE_TEST: "1",
    }),
    onStdout: (chunk) => appendFileSync(eventsFile, chunk, "utf8"),
    onStderr: (chunk) => appendFileSync(eventsFile, chunk, "utf8"),
  });
  const durationSeconds = Math.round((Date.now() - started) / 100) / 10;

  const { events } = parseEvents(result.stdout);
  const launches = findAgentLaunches(events);

  let state = null;
  let taskSummary = null;
  let completed = [];
  if (existsSync(statePath(sandbox))) {
    try {
      state = loadState(sandbox);
      completed = Object.values(state.tasks)
        .filter((task) => task.status === "completed" && task.evidence)
        .map((task) => ({ id: task.id, owner: task.owner, evidence: task.evidence }));
      taskSummary = {
        total: Object.keys(state.tasks).length,
        completed: completed.length,
        inProgress: Object.values(state.tasks).filter((task) => task.status === "in_progress").length,
      };
    } catch (error) {
      taskSummary = { error: error.message };
    }
  }

  const checks = [
    {
      name: "OpenCode exited successfully",
      ok: result.code === 0 && !result.timedOut,
      detail: result.timedOut
        ? `timed out after ${durationSeconds}s`
        : `exit ${result.code}`,
    },
    {
      name: "At least one specialist was launched",
      ok: launches.length > 0,
      detail: launches.length ? launches.join(", ") : "no subagent launch found in JSON events",
    },
    {
      name: "State file exists",
      ok: existsSync(statePath(sandbox)),
      detail: statePath(sandbox),
    },
    {
      name: "At least one task completed with evidence",
      ok: completed.length > 0,
      detail: completed.map((task) => `${task.id}: ${task.evidence.slice(0, 80)}`).join(" | ") || "none",
    },
  ];
  const ok = checks.every((check) => check.ok);

  const report = {
    ok,
    runId,
    startedAt: timestamp(),
    durationSeconds,
    opencode: { command: opencode.command, version },
    sandbox,
    eventsFile,
    launches,
    tasks: taskSummary,
    completed,
    checks,
    exitCode: result.code,
    timedOut: result.timedOut,
    stderrSample: result.stderr.slice(0, 4000),
  };
  await writeJsonAtomic(resultFile, report);

  console.log("RESULTS\n");
  for (const check of checks) {
    console.log(`  [${check.ok ? "PASS" : "FAIL"}] ${check.name} — ${check.detail}`);
  }
  console.log(`\nDuration: ${durationSeconds}s`);
  console.log(`Events:   ${eventsFile}`);
  console.log(`Report:   ${resultFile}`);

  if (result.stderr.trim()) {
    console.log(`\nStderr (tail):\n${result.stderr.trim().split(/\r?\n/).slice(-12).join("\n")}`);
  }

  if (ok) {
    console.log("\nLIVE TEST PASSED: the orchestrator launched a specialist and recorded evidence.\n");
  } else {
    console.log("\nLIVE TEST FAILED: inspect the event log and result.json above.\n");
    process.exitCode = 1;
  }
}

function buildPrompt(problemText) {
  return `HACKFORGE LIVE TEST — minimal, do exactly this and then stop.

This workspace is already initialized with .hackforge/state.json.

Problem (use this as the input): ${problemText}

Steps:
1. Run \`hackforge status\`.
2. Claim task 1.1 for its owner: \`hackforge claim 1.1 --agent problem-analyst\`.
3. Launch the problem-analyst specialist with the subagent tool. Give it only task 1.1: write docs/analysis/problem/PROBLEM_BRIEF.md for the problem above, including users, pain, constraints, judging criteria mapped to observable demo checks, a 90-second demo surface, and facts vs assumptions. It must stay inside docs/analysis/problem/.
4. Verify the file exists and is non-empty.
5. Complete the task: \`hackforge complete 1.1 --agent problem-analyst --evidence "docs/analysis/problem/PROBLEM_BRIEF.md written and verified"\`.
6. Run \`hackforge status\` and stop.

Rules:
- Do not claim or start any other task.
- Do not write other project files.
- Do not fabricate research or test results.
- If a step fails, report the exact error and stop.`;
}

async function ensureShim() {
  const dir = path.join(ROOT, ".hackforge", "bin");
  await ensureDir(dir);
  const bin = path.join(ROOT, "bin", "hackforge.mjs").replace(/\\/g, "/");
  if (process.platform === "win32") {
    await writeText(path.join(dir, "hackforge.cmd"), `@echo off\r\nnode "${bin}" %*\r\n`);
  } else {
    await writeText(path.join(dir, "hackforge"), `#!/bin/sh\nnode "${bin}" "$@"\n`);
  }
  return dir;
}
