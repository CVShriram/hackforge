import path from "node:path";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { readText, ensureDir, writeText, writeJsonAtomic } from "./lib/fsutil.mjs";
import { createState, statePath } from "./state.mjs";
import { STAGES, TASKS } from "./stages.mjs";

const ROOT_MEMORY_FILES = [
  "PROJECT_BRIEF.md",
  "PROJECT_STATE.md",
  "ROADMAP.md",
  "ARCHITECTURE.md",
  "API_CONTRACTS.md",
  "DATABASE_SCHEMA.md",
  "DECISIONS.md",
  "TEST_REPORT.md",
  "DEPLOYMENT.md",
];

const WORK_DIRS = [
  "docs/analysis/problem",
  "docs/analysis/research",
  "docs/analysis/metrics",
  "docs/analysis/ideas",
  "docs/analysis/evaluation",
  "docs/product/acceptance",
  "docs/architecture/frontend",
  "docs/database",
  "docs/design",
  "docs/api",
  "docs/testing/plan",
  "docs/testing/reports",
  "docs/testing/bugs",
  "docs/security",
  "docs/reviews",
  "docs/deployment",
  "docs/pitch/demo",
];

export function stageTable() {
  return STAGES.map(
    (stage) => `| ${stage.number} | ${stage.name} | pending | ${stage.exit} |`,
  ).join("\n");
}

export function renderTemplate(text, values) {
  return Object.entries(values).reduce(
    (out, [key, value]) => out.replaceAll(`{{${key}}}`, value),
    text,
  );
}

export async function scaffoldProject(target, options = {}) {
  const root = path.resolve(target);
  const templateDir = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "..",
    "templates",
    "project",
  );

  await ensureDir(root);
  for (const dir of WORK_DIRS) await ensureDir(path.join(root, dir));
  await ensureDir(path.join(root, ".hackforge"));

  const stateFile = statePath(root);
  if (existsSync(stateFile) && !options.force) {
    throw new Error(
      `HACKFORGE is already initialized at ${root}. Use --force to reset state and overwrite memory files.`,
    );
  }

  const name = options.name || path.basename(root);
  const problem = options.problem || "Not provided. Run the problem-analyst before building.";
  const values = {
    PROJECT_NAME: name,
    PROBLEM: problem,
    DATE: new Date().toISOString().slice(0, 10),
    STAGE_TABLE: stageTable(),
    TASK_COUNT: String(TASKS.length),
  };

  const created = [];
  const skipped = [];

  for (const file of ROOT_MEMORY_FILES) {
    const destination = path.join(root, file);
    if (existsSync(destination) && !options.force) {
      skipped.push(file);
      continue;
    }
    const source = path.join(templateDir, file);
    const rendered = renderTemplate(await readText(source), values);
    await writeText(destination, rendered);
    created.push(file);
  }

  const agentsFile = path.join(root, "AGENTS.md");
  const marker = "<!-- HACKFORGE:WORKFLOW -->";
  if (!existsSync(agentsFile)) {
    await writeText(agentsFile, targetAgentsTemplate(values));
    created.push("AGENTS.md");
  } else {
    const current = await readText(agentsFile);
    if (!current.includes(marker)) {
      await writeText(agentsFile, `${current.replace(/\s+$/, "")}\n\n${targetAgentsTemplate(values)}`);
      created.push("AGENTS.md (appended)");
    } else {
      skipped.push("AGENTS.md (already contains HACKFORGE block)");
    }
  }

  const gitignore = path.join(root, ".gitignore");
  if (!existsSync(gitignore)) {
    await writeText(
      gitignore,
      [
        "node_modules/",
        ".env",
        ".env.*",
        "!.env.example",
        ".hackforge/tmp/",
        ".hackforge/bench/",
        "*.log",
        "coverage/",
        "dist/",
        "build/",
        "",
      ].join("\n"),
    );
    created.push(".gitignore");
  } else {
    skipped.push(".gitignore (left unchanged)");
  }

  const state = createState({ problem, name, root });
  await writeJsonAtomic(stateFile, state);
  created.push(".hackforge/state.json");

  await writeText(
    path.join(root, ".hackforge", "README.md"),
    [
      "# HACKFORGE runtime state",
      "",
      "`state.json` is the machine-readable delivery board. Do not hand-edit it",
      "while an agent is working; use the CLI instead:",
      "",
      "```powershell",
      "hackforge status",
      "hackforge next --json",
      "hackforge claim 1.1 --agent problem-analyst",
      "hackforge complete 1.1 --agent problem-analyst --evidence \"docs/analysis/problem/PROBLEM_BRIEF.md\"",
      "```",
      "",
      "Leases in this file prevent two agents from writing overlapping files at the same time.",
      "",
    ].join("\n"),
  );
  created.push(".hackforge/README.md");

  return { root, created, skipped, state };
}

function targetAgentsTemplate(values) {
  return `<!-- HACKFORGE:WORKFLOW -->
# HACKFORGE project instructions

This project is run by the HACKFORGE orchestrator (\`hackforge\`).

- Problem: ${values.PROBLEM}
- Read \`PROJECT_STATE.md\`, \`PROJECT_BRIEF.md\` and the relevant design document before editing.
- Never edit a file outside your task's declared write scope.
- Claim work before editing: \`hackforge claim <task> --agent <agent-id>\`.
- Finish with evidence: \`hackforge complete <task> --agent <agent-id> --evidence "<real result>"\`.
- Report failures with \`hackforge fail <task> --agent <agent-id> --reason "<observed error>"\`.
- Never claim tests passed without pasting real command output into \`TEST_REPORT.md\`.
- Update \`PROJECT_STATE.md\` and \`ROADMAP.md\` after each milestone.
- Ask before deployment to production, publishing, force-pushing, or deleting data.
`;
}
