import path from "node:path";
import { readdir } from "node:fs/promises";
import { existsSync, readFileSync, appendFileSync } from "node:fs";
import { ensureDir, readText, slugify, timestamp, writeJsonAtomic, writeText } from "./lib/fsutil.mjs";
import { findAgentLaunches, locateOpenCode, nestedEnv, parseEvents, resolveModel, run, collectNumbers } from "./lib/process.mjs";
import { scaffoldProject } from "./scaffold.mjs";
import { loadState, progress, statePath } from "./state.mjs";
import { STAGES } from "./stages.mjs";

export const PROFILES = {
  plan: {
    name: "plan",
    description: "Stages S1–S3: problem intelligence, research/idea selection, MVP definition.",
    prompt: (problem) => `Run a HACKFORGE planning benchmark for the problem below.

PROBLEM:
${problem}

Scope: complete stages S1, S2 and S3 only (problem intelligence, research + idea selection, product planning). Stop after the MVP brief, roadmap, acceptance criteria and decision record are written.

Rules:
1. The orchestrator must launch at least two different specialist subagents in parallel when dependencies allow (for example problem-analyst and researcher).
2. Use the hackforge CLI (\`hackforge next\`, \`hackforge claim <task> --agent <owner>\`, \`hackforge complete <task> --agent <owner> --evidence "..."\`) to schedule and record work.
3. Write the required project memory files with real content for this problem. Do not invent research URLs; mark unknown evidence as UNVERIFIED.
4. Do not start implementation. Do not claim tests or deployment happened.
5. Finish by running \`hackforge status\` and reporting the completed/counts.

At the end, reply with a short summary: selected idea, MVP capabilities, and task counts.`,
  },
  full: {
    name: "full",
    description: "All 11 stages, including implementation, tests, review, deployment prep and pitch.",
    prompt: (problem) => `Run a HACKFORGE full-build benchmark for the problem below.

PROBLEM:
${problem}

Build a demonstrable MVP end to end. Use the orchestrator to schedule every stage in .hackforge/state.json, launch the right specialist subagents, and respect file-scope leases. Use parallel branches only when write scopes do not overlap.

Rules:
1. Never fabricate test, security, deployment or benchmark results. Record NOT RUN when something was not executed.
2. Run the automated tests you write and paste real output into TEST_REPORT.md.
3. Do not deploy to production without explicit approval. Prepare deployment instead.
4. Keep the demo path working above all else.
5. Finish with \`hackforge status\` and a concise summary of what works, what does not, and the exact demo command.`,
  },
};

export async function runBenchmark(options = {}) {
  const root = path.resolve(options.root || process.cwd());
  const profileKey = options.profile || "plan";
  const profile = PROFILES[profileKey];
  if (!profile) throw new Error(`Unknown benchmark profile "${profileKey}". Use plan or full.`);

  const opencode = locateOpenCode();
  if (!opencode.command) throw new Error("OpenCode CLI not found. Set OPENCODE_BIN or install OpenCode.");

  const problemDir = path.join(root, "benchmarks", "problems");
  const allProblemFiles = (await readdir(problemDir)).filter((file) => file.endsWith(".md"));
  const selected = options.problems?.length
    ? allProblemFiles.filter((file) =>
        options.problems.some((requested) => file === requested || file === `${requested}.md`),
      )
    : allProblemFiles;

  if (!selected.length) throw new Error(`No benchmark problems found in ${problemDir}`);

  const runId = `${new Date().toISOString().replace(/[:.]/g, "-")}-${profileKey}`;
  const outDir = path.resolve(options.outDir || path.join(root, "benchmarks", "results", runId));
  const logDir = path.join(root, ".hackforge", "bench", runId);
  await ensureDir(outDir);
  await ensureDir(logDir);
  const shim = await ensureShim(root);
  const model = resolveModel(opencode.command);
  if (!model) {
    console.log("Warning: no model could be resolved. Set HACKFORGE_MODEL (for example opencode/big-pickle).");
  }

  const results = [];
  for (const file of selected) {
    const text = await readText(path.join(problemDir, file));
    const problem = extractProblem(text);
    const slug = slugify(file.replace(/\.md$/, ""));
    const sandbox = path.join(logDir, slug);
    await scaffoldProject(sandbox, { problem, name: slug });

    const logFile = path.join(logDir, `${slug}.jsonl`);
    const startedAt = timestamp();
    const args = [
      "run",
      "--agent", "hackforge",
      "--format", "json",
      "--auto",
      "--title", `HACKFORGE benchmark: ${slug} (${profileKey})`,
    ];
    if (model) args.push("--model", model);
    args.push(profile.prompt(problem));
    const result = await run(opencode.command, args, {
      cwd: sandbox,
      timeoutMs: Number(options.timeoutMinutes || (profileKey === "plan" ? 20 : 60)) * 60_000,
      env: nestedEnv({ PATH: `${shim}${path.delimiter}${process.env.PATH}`, HACKFORGE_BENCH: "1" }),
      onStdout: (chunk) => {
        appendFileSync(logFile, chunk, "utf8");
      },
      onStderr: (chunk) => {
        appendFileSync(logFile, chunk, "utf8");
      },
    });

    const { events } = parseEvents(result.stdout);
    const usage = extractUsage(events);
    const launches = findAgentLaunches(events);
    let stateSummary = null;
    let taskCounts = null;
    if (existsSync(statePath(sandbox))) {
      const state = loadState(sandbox);
      const p = progress(state);
      taskCounts = {
        total: p.total, completed: p.completed, skipped: p.skipped,
        inProgress: p.inProgress, pending: p.pending, blocked: p.blocked,
      };
      stateSummary = {
        stages: p.stages.map((stage) => ({ id: stage.id, status: stage.status })),
        metrics: p.metrics,
      };
    }

    const planStages = ["S1", "S2", "S3"];
    const planComplete = stateSummary?.stages
      .filter((stage) => planStages.includes(stage.id))
      .every((stage) => stage.status === "completed");

    results.push({
      problem: { file, slug, title: extractTitle(text) },
      profile: profileKey,
      startedAt,
      finishedAt: timestamp(),
      durationSeconds: Math.round(result.durationMs / 100) / 10,
      exitCode: result.code,
      timedOut: result.timedOut,
      agentLaunches: launches,
      planCompleted: Boolean(planComplete),
      planSeconds: planComplete ? Math.round(result.durationMs / 100) / 10 : null,
      mvpProduced: stateSummary
        ? ["S5", "S6"].every((id) => stateSummary.stages.find((stage) => stage.id === id)?.status === "completed")
        : null,
      tasks: taskCounts,
      usage,
      rawLog: path.relative(root, logFile).split(path.sep).join("/"),
      stderrSample: result.stderr.slice(0, 4000),
      notes: buildNotes({ result, launches, taskCounts, profileKey }),
    });
  }

  const summary = {
    runId,
    profile: profileKey,
    profileDescription: profile.description,
    generatedAt: timestamp(),
    opencode: { command: opencode.command, version: versionFromRoot(root) },
    results,
    caveat:
      "Every value in this file comes from an observed run. null means not measured. Raw event logs are stored under .hackforge/bench (gitignored) on the machine that ran the benchmark.",
  };

  await writeJsonAtomic(path.join(outDir, "results.json"), summary);
  await writeText(path.join(outDir, "SUMMARY.md"), renderBenchmarkSummary(summary));
  return { outDir, summary };
}

function versionFromRoot(root) {
  try {
    return JSON.parse(readFileSync(path.join(root, "package.json"), "utf8")).version;
  } catch {
    return null;
  }
}

function extractProblem(text) {
  const stripped = text.replace(/^---[\s\S]*?---\s*/, "");
  return stripped.trim();
}

function extractTitle(text) {
  const match = text.match(/^#\s+(.+)$/m);
  return match ? match[1].trim() : "Untitled problem";
}

export function extractUsage(events) {
  const totals = {};
  const add = (key, value) => {
    if (typeof value === "number" && Number.isFinite(value)) totals[key] = (totals[key] || 0) + value;
  };

  for (const event of events) {
    // OpenCode V2 step_finish shape:
    // { type: "step_finish", part: { tokens: { input, output, reasoning, cache: { read, write } }, cost } }
    const tokens = event?.part?.tokens;
    if (tokens && typeof tokens === "object") {
      add("inputTokens", tokens.input);
      add("outputTokens", tokens.output);
      add("reasoningTokens", tokens.reasoning);
      add("cacheReadTokens", tokens.cache?.read);
      add("cacheWriteTokens", tokens.cache?.write);
      const total = ["input", "output", "reasoning"]
        .map((key) => (typeof tokens[key] === "number" ? tokens[key] : 0))
        .reduce((sum, value) => sum + value, 0);
      if (total > 0) add("totalTokens", total);
    }
    add("cost", event?.part?.cost);

    // Fallbacks for providers or versions that report flat token counters.
    const keys = ["inputTokens", "outputTokens", "totalTokens", "input_tokens", "output_tokens", "total_tokens", "totalCost"];
    for (const found of collectNumbers(event, keys)) add(found.key, found.value);
  }

  return Object.keys(totals).length ? totals : null;
}

function buildNotes({ result, launches, taskCounts, profileKey }) {
  const notes = [];
  if (result.timedOut) notes.push("Run hit the timeout and was terminated.");
  if (result.code !== 0) notes.push(`OpenCode exited with code ${result.code}.`);
  if (!launches.length) notes.push("No subagent launch was detected in the JSON event stream.");
  if (!taskCounts) notes.push("No HACKFORGE state file was produced.");
  if (profileKey === "plan") notes.push("MVP time is intentionally null: the plan profile stops before implementation.");
  return notes;
}

async function ensureShim(root) {
  const dir = path.join(root, ".hackforge", "bin");
  await ensureDir(dir);
  const bin = path.join(root, "bin", "hackforge.mjs").replace(/\\/g, "/");
  if (process.platform === "win32") {
    await writeText(path.join(dir, "hackforge.cmd"), `@echo off\r\nnode "${bin}" %*\r\n`);
  } else {
    await writeText(path.join(dir, "hackforge"), `#!/bin/sh\nnode "${bin}" "$@"\n`);
  }
  return dir;
}

export function renderBenchmarkSummary(summary) {
  const lines = [
    `# HACKFORGE benchmark — ${summary.runId}`,
    "",
    `Profile: **${summary.profile}** — ${summary.profileDescription}`,
    "",
    "> Generated from observed runs only. `—` means not measured.",
    "",
    "| Problem | Time (s) | Plan complete | MVP complete | Tasks done | Launches | Tokens | Cost | Exit |",
    "| --- | ---: | --- | --- | ---: | --- | ---: | ---: | ---: |",
  ];
  for (const result of summary.results) {
    const tokens =
      result.usage?.totalTokens ?? result.usage?.total_tokens ?? result.usage?.tokens ?? null;
    lines.push(
      `| ${result.problem.title} | ${result.durationSeconds} | ${yesNo(result.planCompleted)} | ${yesNo(result.mvpProduced)} | ${result.tasks ? `${result.tasks.completed}/${result.tasks.total}` : "—"} | ${result.agentLaunches.join(", ") || "none detected"} | ${tokens ?? "—"} | ${result.usage?.cost ?? "—"} | ${result.exitCode ?? "—"} |`,
    );
  }
  lines.push("", "## Notes", "");
  for (const result of summary.results) {
    lines.push(`### ${result.problem.title}`, "");
    lines.push(`- Raw log: \`${result.rawLog}\``);
    for (const note of result.notes) lines.push(`- ${note}`);
    lines.push("");
  }
  lines.push("## Caveat", "", summary.caveat, "");
  return lines.join("\n");
}

function yesNo(value) {
  if (value === null || value === undefined) return "—";
  return value ? "yes" : "no";
}

export { STAGES };
