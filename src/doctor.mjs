import { spawnSync } from "node:child_process";
import { locateOpenCode, versionOf } from "./lib/process.mjs";
import { validateRepository } from "./validate.mjs";

export async function doctor({ root, live = false } = {}) {
  const checks = [];
  const add = (name, status, detail = "") => checks.push({ name, status, detail });

  const nodeMajor = Number(process.versions.node.split(".")[0]);
  if (nodeMajor >= 20) add("Node.js", "pass", `v${process.versions.node}`);
  else add("Node.js", "fail", `v${process.versions.node}; Node 20+ required`);

  const git = spawnSync("git", ["--version"], { encoding: "utf8", windowsHide: true });
  if (git.status === 0) add("Git", "pass", git.stdout.trim());
  else add("Git", "fail", "git is not on PATH");

  const opencode = locateOpenCode();
  if (!opencode.command) {
    add("OpenCode CLI", "fail", "not on PATH. Set OPENCODE_BIN to opencode-cli.exe.");
  } else {
    const version = versionOf(opencode.command);
    add("OpenCode CLI", version ? "pass" : "warn", `${opencode.command} (${version || "version unknown"}, ${opencode.source})`);
    if (version && Number(version.split(".")[0]) < 2) {
      add("OpenCode version", "fail", `v${version} is V1; HACKFORGE targets V2 (v2.x)`);
    } else {
      add("OpenCode version", "pass", `v${version} supports V2 agents and permissions`);
    }
  }

  if (root) {
    const validation = await validateRepository(root);
    add(
      "Configuration",
      validation.ok ? "pass" : "fail",
      validation.ok ? `${validation.checks.length} checks passed` : validation.errors.slice(0, 3).join("; "),
    );
  }

  if (live) {
    if (!opencode.command) {
      add("Live launch", "fail", "cannot run without the OpenCode CLI");
    } else {
      add("Live launch", "warn", "Run `npm run live-test` to prove the orchestrator can launch specialists.");
    }
  }

  return {
    ok: checks.every((check) => check.status !== "fail"),
    checks,
    opencode,
  };
}

export function formatDoctor(result) {
  const icon = { pass: "PASS", warn: "WARN", fail: "FAIL" };
  const lines = result.checks.map(
    (check) => `[${icon[check.status]}] ${check.name}${check.detail ? ` — ${check.detail}` : ""}`,
  );
  lines.push("", result.ok ? "Environment is ready for HACKFORGE." : "Environment is not ready; fix the failures above.");
  return lines.join("\n");
}
