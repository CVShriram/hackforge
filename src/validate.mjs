import path from "node:path";
import { fileURLToPath } from "node:url";
import { readdir, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { readText } from "./lib/fsutil.mjs";
import { parseFrontmatter } from "./lib/frontmatter.mjs";
import { parseJsonc } from "./lib/jsonc.mjs";
import { AGENT_IDS, AGENT_ROLES, validatePlan } from "./stages.mjs";

export const EXPECTED_SKILLS = [
  "problem-analysis",
  "competitor-research",
  "rapid-prototyping",
  "architecture-design",
  "uiux-implementation",
  "api-integration",
  "debugging",
  "automated-testing",
  "security-review",
  "deployment",
  "pitch-preparation",
];

export const REQUIRED_AGENT_SECTIONS = [
  "role",
  "responsibilities",
  "inputs",
  "outputs",
  "collaboration",
  "error handling",
  "verification",
];

export function repoRoot() {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
}

export async function validateRepository(root = repoRoot()) {
  const errors = [];
  const warnings = [];
  const checks = [];

  const pass = (name, detail = "") => checks.push({ name, status: "pass", detail });
  const fail = (name, detail) => {
    checks.push({ name, status: "fail", detail });
    errors.push(`${name}: ${detail}`);
  };
  const warn = (name, detail) => {
    checks.push({ name, status: "warn", detail });
    warnings.push(`${name}: ${detail}`);
  };

  const planErrors = validatePlan();
  if (planErrors.length) fail("Delivery DAG", planErrors.join("; "));
  else pass("Delivery DAG", "11 stages, dependency graph acyclic, scopes declared");

  const agentsDir = path.join(root, ".opencode", "agents");
  const agentFiles = existsSync(agentsDir)
    ? (await readdir(agentsDir)).filter((file) => file.endsWith(".md"))
    : [];
  const agentIds = agentFiles.map((file) => file.replace(/\.md$/, ""));
  for (const id of AGENT_IDS) {
    if (!agentIds.includes(id)) fail("Agent inventory", `missing .opencode/agents/${id}.md`);
  }
  const extraAgents = agentIds.filter((id) => !AGENT_IDS.includes(id));
  if (extraAgents.length) warn("Agent inventory", `extra agents not in the plan: ${extraAgents.join(", ")}`);
  if (AGENT_IDS.every((id) => agentIds.includes(id))) pass("Agent inventory", `${AGENT_IDS.length} agents found`);

  for (const role of AGENT_ROLES) {
    const file = path.join(agentsDir, `${role.id}.md`);
    if (!existsSync(file)) continue;
    try {
      const { data, body } = parseFrontmatter(await readText(file), file);
      if (!data.description) fail(`Agent ${role.id}`, "missing description frontmatter");
      if (data.mode !== role.mode) fail(`Agent ${role.id}`, `mode must be "${role.mode}", found "${data.mode}"`);
      if (body.trim().length < 300) fail(`Agent ${role.id}`, "system prompt is suspiciously short");
      const lower = body.toLowerCase();
      for (const section of REQUIRED_AGENT_SECTIONS) {
        if (!lower.includes(section)) fail(`Agent ${role.id}`, `prompt is missing the "${section}" section`);
      }
      const mention = AGENT_IDS.some((other) => other !== role.id && lower.includes(other));
      if (!mention && role.id !== "problem-analyst") {
        warn(`Agent ${role.id}`, "prompt does not mention any collaborator agent by name");
      }
    } catch (error) {
      fail(`Agent ${role.id}`, error.message);
    }
  }
  if (!errors.some((error) => error.startsWith("Agent "))) pass("Agent prompts", "frontmatter, length and required sections valid");

  const configFile = path.join(root, "opencode.jsonc");
  if (!existsSync(configFile)) {
    fail("OpenCode config", "opencode.jsonc is missing");
  } else {
    try {
      const config = parseJsonc(await readText(configFile), "opencode.jsonc");
      if (config.default_agent !== "hackforge") fail("OpenCode config", "default_agent must be \"hackforge\"");
      const configured = config.agents || {};
      for (const id of AGENT_IDS) {
        if (!configured[id]) fail("Agent permissions", `agents.${id} is not configured`);
        else if (!Array.isArray(configured[id].permissions)) fail("Agent permissions", `agents.${id}.permissions must be an array`);
      }
      const orchestrator = configured.hackforge?.permissions || [];
      const canLaunch = orchestrator.some(
        (rule) => rule.action === "*" || rule.action === "subagent"
          ? rule.effect === "allow"
          : false,
      );
      if (!canLaunch) fail("Orchestrator permissions", "hackforge cannot launch subagents");
      for (const id of AGENT_IDS.filter((agent) => agent !== "hackforge")) {
        const rules = configured[id]?.permissions || [];
        if (!rules.some((rule) => rule.action === "subagent" && rule.effect === "deny")) {
          fail("Agent permissions", `${id} must deny nested subagents to prevent runaway recursion`);
        }
      }
      const dangerous = (config.permissions || []).filter(
        (rule) => rule.effect === "allow" && /git push.*force|push\s+-f|reset --hard|rm -rf/i.test(rule.resource),
      );
      if (dangerous.length) fail("Global safety", `unsafe shell allow rules: ${dangerous.map((r) => r.resource).join(", ")}`);
      else pass("OpenCode config", "default agent, permissions and safety guards valid");
    } catch (error) {
      fail("OpenCode config", error.message);
    }
  }

  const skillsDir = path.join(root, ".opencode", "skills");
  for (const id of EXPECTED_SKILLS) {
    const file = path.join(skillsDir, id, "SKILL.md");
    if (!existsSync(file)) {
      fail("Skill inventory", `missing .opencode/skills/${id}/SKILL.md`);
      continue;
    }
    try {
      const { data, body } = parseFrontmatter(await readText(file), file);
      if (!data.description) fail(`Skill ${id}`, "missing description frontmatter");
      if (body.trim().length < 400) fail(`Skill ${id}`, "skill is too short to be actionable");
      if (!/##\s+Workflow/i.test(body)) fail(`Skill ${id}`, "missing Workflow section");
      if (!/##\s+Verification/i.test(body)) fail(`Skill ${id}`, "missing Verification section");
    } catch (error) {
      fail(`Skill ${id}`, error.message);
    }
  }
  if (!errors.some((error) => error.startsWith("Skill "))) pass("Skill inventory", `${EXPECTED_SKILLS.length} skills found`);

  const commandsDir = path.join(root, ".opencode", "commands");
  const commandFiles = existsSync(commandsDir)
    ? (await readdir(commandsDir)).filter((file) => file.endsWith(".md"))
    : [];
  if (!commandFiles.length) fail("Command inventory", "no slash commands found");
  for (const file of commandFiles) {
    try {
      const { data, body } = parseFrontmatter(await readText(path.join(commandsDir, file)), file);
      if (!body.trim()) fail(`Command ${file}`, "empty prompt body");
      if (data.agent && !AGENT_IDS.includes(data.agent)) fail(`Command ${file}`, `unknown agent "${data.agent}"`);
    } catch (error) {
      fail(`Command ${file}`, error.message);
    }
  }
  if (commandFiles.length && !errors.some((error) => error.startsWith("Command "))) {
    pass("Command inventory", `${commandFiles.length} slash commands found`);
  }

  const requiredRepoFiles = ["AGENTS.md", "README.md", "LICENSE", ".env.example", ".gitignore"];
  for (const file of requiredRepoFiles) {
    if (!existsSync(path.join(root, file))) fail("Repository files", `${file} is missing`);
  }
  if (requiredRepoFiles.every((file) => existsSync(path.join(root, file)))) {
    pass("Repository files", "README, AGENTS.md, license and env template present");
  }

  for (const file of [
    "PROJECT_BRIEF.md",
    "PROJECT_STATE.md",
    "ROADMAP.md",
    "ARCHITECTURE.md",
    "API_CONTRACTS.md",
    "DATABASE_SCHEMA.md",
    "DECISIONS.md",
    "TEST_REPORT.md",
    "DEPLOYMENT.md",
  ]) {
    if (!existsSync(path.join(root, "templates", "project", file))) {
      fail("Project memory templates", `templates/project/${file} is missing`);
    }
  }
  pass("Project memory templates", "all 9 required memory files have templates");

  if (existsSync(path.join(root, ".env"))) fail("Secret hygiene", ".env must never be committed");
  const secretFindings = await scanSecrets(root);
  if (secretFindings.length) {
    fail("Secret scan", secretFindings.map((finding) => `${finding.file}:${finding.line} (${finding.rule})`).join(", "));
  } else {
    pass("Secret scan", "no API keys, private keys or .env content detected");
  }

  return { ok: errors.length === 0, errors, warnings, checks };
}

const SECRET_RULES = [
  { name: "private-key", pattern: /-----BEGIN (RSA |EC |OPENSSH |PGP )?PRIVATE KEY-----/ },
  { name: "aws-access-key", pattern: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: "github-token", pattern: /\bgh[pousr]_[A-Za-z0-9]{36,}\b/ },
  { name: "openai-key", pattern: /\bsk-[A-Za-z0-9]{20,}\b/ },
  { name: "anthropic-key", pattern: /\bsk-ant-[A-Za-z0-9_-]{20,}\b/ },
  { name: "slack-token", pattern: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/ },
  { name: "google-api-key", pattern: /\bAIza[0-9A-Za-z_-]{35}\b/ },
];

export async function scanSecrets(root) {
  const findings = [];
  const skip = new Set([".git", "node_modules", ".hackforge", "dist", "build", "coverage", ".pytest_cache"]);
  const extensions = new Set([
    ".md", ".js", ".mjs", ".cjs", ".ts", ".tsx", ".jsx", ".json", ".jsonc",
    ".yml", ".yaml", ".toml", ".env", ".example", ".ps1", ".sh", ".py", ".txt",
  ]);

  async function walk(dir) {
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (skip.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        await walk(full);
        continue;
      }
      const info = await stat(full);
      if (info.size > 512 * 1024) continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (!extensions.has(ext) && !entry.name.startsWith(".env")) continue;
      const text = await readText(full);
      const lines = text.split(/\r?\n/);
      lines.forEach((line, index) => {
        for (const rule of SECRET_RULES) {
          if (rule.pattern.test(line) && !line.includes("EXAMPLE") && !line.includes("placeholder")) {
            findings.push({
              file: path.relative(root, full).split(path.sep).join("/"),
              line: index + 1,
              rule: rule.name,
            });
          }
        }
      });
    }
  }

  await walk(root);
  return findings;
}

export function formatValidation(result) {
  const lines = [];
  const icon = { pass: "PASS", warn: "WARN", fail: "FAIL" };
  for (const check of result.checks) {
    lines.push(`[${icon[check.status]}] ${check.name}${check.detail ? ` — ${check.detail}` : ""}`);
  }
  if (result.warnings.length) {
    lines.push("", "Warnings:");
    for (const warning of result.warnings) lines.push(`  - ${warning}`);
  }
  if (result.errors.length) {
    lines.push("", "Errors:");
    for (const error of result.errors) lines.push(`  - ${error}`);
  }
  lines.push("", result.ok ? "HACKFORGE configuration is valid." : "HACKFORGE configuration is INVALID.");
  return lines.join("\n");
}
