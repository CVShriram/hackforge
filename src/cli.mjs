import path from "node:path";
import { existsSync } from "node:fs";
import { readFileSync } from "node:fs";
import {
  claimTask, completeTask, failTask, loadState, progress, readyTasks, releaseTask,
  renewLease, saveState, skipTask, HackforgeError, activeConflicts, statePath,
} from "./state.mjs";
import { scaffoldProject } from "./scaffold.mjs";
import { validateRepository, formatValidation } from "./validate.mjs";
import { doctor, formatDoctor } from "./doctor.mjs";
import { runBenchmark } from "./benchmark.mjs";
import { STAGES } from "./stages.mjs";
import { repoRoot } from "./validate.mjs";
import { locateOpenCode } from "./lib/process.mjs";

const HELP = `HACKFORGE — autonomous multi-agent software engineering for hackathons

USAGE
  hackforge <command> [options]

PROJECT COMMANDS
  init [dir] --problem "<statement>" [--name <name>] [--force]
      Scaffold project memory, .hackforge/state.json and AGENTS.md.

  status [--dir <dir>] [--json]
      Show stage board, progress, active leases and escalations.

  next [--dir <dir>] [--json]
      Show the next dependency-safe, file-conflict-free parallel batches.

  claim <task-id> --agent <owner> [--ttl <minutes>] [--scope <path> ...]
      Acquire a lease. The agent must be the task owner.

  renew <task-id> --agent <owner> [--ttl <minutes>]
  release <task-id> [--agent <owner>]
  complete <task-id> --agent <owner> --evidence "<real result>"
  fail <task-id> --agent <owner> --reason "<observed failure>"
  skip <task-id> --reason "<why>" --force

QUALITY COMMANDS
  validate [--dir <dir>] [--json]
      Validate agents, skills, commands, permissions, DAG, memory templates and secrets.

  doctor [--dir <dir>] [--json]
      Check Node, Git, OpenCode CLI version and repository configuration.

BENCHMARK
  bench [--profile plan|full] [--problems a,b] [--timeout <minutes>] [--out <dir>]
      Run real OpenCode orchestrations and record observed results only.

EXAMPLES
  hackforge init . --problem "A campus lost-and-found app"
  hackforge next --json
  hackforge claim 1.1 --agent problem-analyst
  hackforge complete 1.1 --agent problem-analyst --evidence "docs/analysis/problem/PROBLEM_BRIEF.md"
  hackforge bench --profile plan --problems campus-lost-and-found
`;

export async function main(argv) {
  const { command, positionals, flags } = parseArgs(argv);
  if (!command || command === "help" || flags.help) {
    console.log(HELP);
    return;
  }
  if (command === "version" || flags.version) {
    console.log(readVersion());
    return;
  }

  switch (command) {
    case "init":
      return cmdInit(positionals, flags);
    case "status":
      return cmdStatus(flags);
    case "next":
      return cmdNext(flags);
    case "claim":
      return cmdClaim(positionals, flags);
    case "renew":
      return cmdRenew(positionals, flags);
    case "release":
      return cmdRelease(positionals, flags);
    case "complete":
      return cmdComplete(positionals, flags);
    case "fail":
      return cmdFail(positionals, flags);
    case "skip":
      return cmdSkip(positionals, flags);
    case "validate":
      return cmdValidate(flags);
    case "doctor":
      return cmdDoctor(flags);
    case "bench":
      return cmdBench(flags);
    default:
      throw new HackforgeError(`Unknown command "${command}". Run "hackforge help".`, "UNKNOWN_COMMAND");
  }
}

function parseArgs(argv) {
  const positionals = [];
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token.startsWith("--")) {
      positionals.push(token);
      continue;
    }
    const eq = token.indexOf("=");
    const key = (eq === -1 ? token.slice(2) : token.slice(2, eq)).toLowerCase();
    if (eq !== -1) {
      flags[key] = token.slice(eq + 1);
    } else if (argv[i + 1] && !argv[i + 1].startsWith("--")) {
      flags[key] = argv[i + 1];
      i += 1;
    } else {
      flags[key] = true;
    }
  }
  return { command: positionals.shift(), positionals, flags };
}

function readVersion() {
  try {
    const pkg = JSON.parse(readFileSync(path.join(repoRoot(), "package.json"), "utf8"));
    return pkg.version;
  } catch {
    return "unknown";
  }
}

function requireFlag(flags, name) {
  if (!flags[name] || flags[name] === true) {
    throw new HackforgeError(`Missing required option --${name}`, "OPTION_REQUIRED");
  }
  return String(flags[name]);
}

function rootFor(flags) {
  if (flags.dir && flags.dir !== true) return path.resolve(String(flags.dir));
  return findStateRoot(process.cwd()) || process.cwd();
}

function findStateRoot(start) {
  let current = path.resolve(start);
  for (;;) {
    if (existsSync(statePath(current))) return current;
    const parent = path.dirname(current);
    if (parent === current) return null;
    current = parent;
  }
}

async function cmdInit(positionals, flags) {
  const target = path.resolve(positionals[0] || ".");
  const problem = flags.problem && flags.problem !== true
    ? String(flags.problem)
    : undefined;
  if (!problem) {
    throw new HackforgeError(
      "Provide the hackathon problem with --problem \"<statement>\". HACKFORGE will not invent the brief.",
      "PROBLEM_REQUIRED",
    );
  }
  const result = await scaffoldProject(target, {
    problem,
    name: flags.name && flags.name !== true ? String(flags.name) : undefined,
    force: Boolean(flags.force),
  });
  console.log(`\nHACKFORGE initialized at ${result.root}\n`);
  console.log(`Created: ${result.created.join(", ") || "nothing"}`);
  if (result.skipped.length) console.log(`Kept existing: ${result.skipped.join(", ")}`);
  console.log(`\nTasks: ${Object.keys(result.state.tasks).length} across ${STAGES.length} stages`);
  console.log("\nNext:");
  console.log("  hackforge status");
  console.log("  hackforge next");
  console.log("  In OpenCode: /hackforge " + problem.slice(0, 80));
}

async function cmdStatus(flags) {
  const root = rootFor(flags);
  const state = loadState(root);
  const p = progress(state);
  const ready = readyTasks(state);
  const conflicts = activeConflictsReport(state);
  const active = Object.values(state.tasks).filter((task) => task.lease);
  const blocked = Object.values(state.tasks).filter((task) => task.status === "blocked");

  if (flags.json) {
    console.log(JSON.stringify({
      project: state.project,
      progress: p,
      activeLeases: active.map((task) => ({ task: task.id, agent: task.lease.agent, expiresAt: task.lease.expiresAt, scope: task.lease.scopes })),
      conflicts,
      ready,
      blocked: blocked.map((task) => ({ task: task.id, attempts: task.attempts, error: task.lastError })),
    }, null, 2));
    return;
  }

  console.log(`\nHACKFORGE — ${state.project.name}`);
  console.log(`Problem: ${state.project.problem}`);
  console.log(`Root: ${root}`);
  console.log(`\nProgress: ${p.completed + p.skipped}/${p.total} tasks (${p.percent}%)  |  in progress: ${p.inProgress}  |  blocked: ${p.blocked}`);
  console.log("\nSTAGE BOARD");
  for (const stage of p.stages) {
    const label = stage.status.toUpperCase().padEnd(12);
    console.log(`  S${STAGES.find((s) => s.id === stage.id).number.toString().padStart(2, "0")}  ${label} ${stage.name}`);
  }
  if (active.length) {
    console.log("\nACTIVE LEASES");
    for (const task of active) {
      console.log(`  ${task.id}  ${task.lease.agent}  ${task.lease.scopes.join(", ")}  until ${task.lease.expiresAt}`);
    }
  }
  if (blocked.length) {
    console.log("\nESCALATIONS (attempt limit reached)");
    for (const task of blocked) console.log(`  ${task.id}  ${task.attempts}/${task.maxAttempts}  ${task.lastError}`);
  }
  if (conflicts.length) {
    console.log("\nCONFLICTS");
    for (const conflict of conflicts) console.log(`  ${conflict.a} <-> ${conflict.b}: ${conflict.left} / ${conflict.right}`);
  }
  if (ready.length) {
    console.log("\nNEXT PARALLEL BATCHES");
    ready.slice(0, 4).forEach((batch, index) => {
      console.log(`  Batch ${index + 1}: ${batch.map((task) => `${task.id} ${task.owner}`).join(" | ")}`);
    });
  }
  console.log("\nHistory tail:");
  for (const entry of state.history.slice(-5)) console.log(`  ${entry.at}  ${entry.event}  ${entry.detail}`);
  console.log("");
}

async function cmdNext(flags) {
  const root = rootFor(flags);
  const state = loadState(root);
  const batches = readyTasks(state);
  await saveState(root, state); // persist expired leases
  if (flags.json) {
    console.log(JSON.stringify(batches, null, 2));
    return;
  }
  if (!batches.length) {
    console.log("No ready tasks. Run `hackforge status` to inspect leases, dependencies and escalations.");
    return;
  }
  console.log(`\n${batches.length} ready parallel batch(es):\n`);
  batches.forEach((batch, index) => {
    console.log(`Batch ${index + 1}`);
    for (const task of batch) {
      console.log(`  ${task.id}  ${task.title}`);
      console.log(`      owner: ${task.owner}   attempts: ${task.attempts}/${task.maxAttempts}`);
      console.log(`      scope: ${task.scope.join(", ")}`);
      console.log(`      outputs: ${task.outputs.join(", ")}`);
    }
    console.log("");
  });
}

async function cmdClaim(positionals, flags) {
  const taskId = positionals[0];
  if (!taskId) throw new HackforgeError("Usage: hackforge claim <task-id> --agent <owner>", "TASK_REQUIRED");
  const root = rootFor(flags);
  const state = loadState(root);
  const scopes = flags.scope
    ? String(flags.scope).split(",").map((scope) => scope.trim()).filter(Boolean)
    : [];
  const task = claimTask(state, taskId, requireFlag(flags, "agent"), {
    ttlMinutes: flags.ttl ? Number(flags.ttl) : undefined,
    scope: scopes,
  });
  await saveState(root, state);
  if (flags.json) {
    console.log(JSON.stringify({ task: task.id, agent: task.lease.agent, scope: task.lease.scopes, expiresAt: task.lease.expiresAt, outputs: task.outputs, acceptance: task.acceptance }, null, 2));
    return;
  }
  console.log(`\nCLAIMED ${task.id} — ${task.title}`);
  console.log(`Agent: ${task.lease.agent}`);
  console.log(`Write scope: ${task.lease.scopes.join(", ")}`);
  console.log(`Lease expires: ${task.lease.expiresAt}`);
  console.log(`Required outputs: ${task.outputs.join(", ")}`);
  console.log(`Acceptance: ${task.acceptance}`);
  console.log("\nWhen finished, run:");
  console.log(`  hackforge complete ${task.id} --agent ${task.lease.agent} --evidence "<files + observed result>"`);
  console.log(`On failure:`);
  console.log(`  hackforge fail ${task.id} --agent ${task.lease.agent} --reason "<exact error>"`);
}

async function cmdRenew(positionals, flags) {
  const root = rootFor(flags);
  const state = loadState(root);
  const task = renewLease(state, requireTask(positionals), requireFlag(flags, "agent"), flags.ttl ? Number(flags.ttl) : undefined);
  await saveState(root, state);
  console.log(`Lease renewed for ${task.id} until ${task.lease.expiresAt}`);
}

async function cmdRelease(positionals, flags) {
  const root = rootFor(flags);
  const state = loadState(root);
  const task = releaseTask(state, requireTask(positionals), flags.agent && flags.agent !== true ? String(flags.agent) : undefined);
  await saveState(root, state);
  console.log(`Lease released for ${task.id}`);
}

async function cmdComplete(positionals, flags) {
  const root = rootFor(flags);
  const state = loadState(root);
  const task = completeTask(state, requireTask(positionals), requireFlag(flags, "agent"), requireFlag(flags, "evidence"));
  await saveState(root, state);
  console.log(`COMPLETED ${task.id} (${task.owner})`);
  const p = progress(state);
  console.log(`Progress: ${p.completed + p.skipped}/${p.total} tasks (${p.percent}%)`);
}

async function cmdFail(positionals, flags) {
  const root = rootFor(flags);
  const state = loadState(root);
  const task = failTask(state, requireTask(positionals), requireFlag(flags, "agent"), requireFlag(flags, "reason"));
  await saveState(root, state);
  if (task.status === "blocked") {
    console.log(`ESCALATED ${task.id}: ${task.attempts}/${task.maxAttempts} attempts used. Human/orchestrator decision required.`);
  } else {
    console.log(`FAILED ${task.id}: attempt ${task.attempts}/${task.maxAttempts}. Retry is allowed with a new root cause.`);
  }
}

async function cmdSkip(positionals, flags) {
  const root = rootFor(flags);
  const state = loadState(root);
  const task = skipTask(state, requireTask(positionals), requireFlag(flags, "reason"), { force: Boolean(flags.force) });
  await saveState(root, state);
  console.log(`SKIPPED ${task.id}: ${flags.reason}`);
}

async function cmdValidate(flags) {
  const root = flags.dir ? path.resolve(String(flags.dir)) : repoRoot();
  const result = await validateRepository(root);
  if (flags.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(formatValidation(result));
  }
  if (!result.ok) process.exitCode = 1;
}

async function cmdDoctor(flags) {
  const root = flags.dir ? path.resolve(String(flags.dir)) : repoRoot();
  const result = await doctor({ root });
  if (flags.json) console.log(JSON.stringify(result, null, 2));
  else console.log(formatDoctor(result));
  if (!result.ok) process.exitCode = 1;
}

async function cmdBench(flags) {
  const root = repoRoot();
  const problems = flags.problems && flags.problems !== true
    ? String(flags.problems).split(",").map((value) => value.trim()).filter(Boolean)
    : undefined;
  const { outDir, summary } = await runBenchmark({
    root,
    profile: flags.profile && flags.profile !== true ? String(flags.profile) : "plan",
    problems,
    timeoutMinutes: flags.timeout ? Number(flags.timeout) : undefined,
    outDir: flags.out && flags.out !== true ? path.resolve(String(flags.out)) : undefined,
  });
  console.log(`\nBenchmark complete: ${outDir}`);
  console.log(`Profile: ${summary.profile}`);
  for (const result of summary.results) {
    console.log(`  ${result.problem.title}: ${result.durationSeconds}s, exit ${result.exitCode}, completed ${result.tasks?.completed ?? "?"}/${result.tasks?.total ?? "?"}, launches: ${result.agentLaunches.join(", ") || "none detected"}`);
  }
  console.log(`\nResults: ${path.join(outDir, "results.json")}`);
  console.log(`Report:  ${path.join(outDir, "SUMMARY.md")}`);
}

function requireTask(positionals) {
  if (!positionals[0]) throw new HackforgeError("Missing <task-id>", "TASK_REQUIRED");
  return positionals[0];
}

function activeConflictsReport(state) {
  const active = Object.values(state.tasks).filter((task) => task.lease && task.status === "in_progress");
  const out = [];
  for (let i = 0; i < active.length; i += 1) {
    for (let j = i + 1; j < active.length; j += 1) {
      const conflicts = activeConflicts(state, active[j]);
      for (const conflict of conflicts) {
        if (conflict.taskId === active[i].id) out.push({ a: active[i].id, b: active[j].id, left: conflict.left, right: conflict.right });
      }
    }
  }
  return out;
}

export { locateOpenCode };
