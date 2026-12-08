import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BIN = path.join(ROOT, "bin", "hackforge.mjs");

function cli(args, options = {}) {
  const result = spawnSync(process.execPath, [BIN, ...args], {
    cwd: options.cwd || ROOT,
    encoding: "utf8",
    windowsHide: true,
  });
  return { code: result.status, stdout: result.stdout, stderr: result.stderr };
}

test("version prints a semver", () => {
  const result = cli(["version"]);
  assert.equal(result.code, 0);
  assert.match(result.stdout.trim(), /^\d+\.\d+\.\d+$/);
});

test("help documents the core commands", () => {
  const result = cli(["help"]);
  assert.equal(result.code, 0);
  for (const command of ["init", "status", "next", "claim", "complete", "fail", "validate", "bench"]) {
    assert.ok(result.stdout.includes(command), `help mentions ${command}`);
  }
});

test("validate --json passes on the shipped repository", () => {
  const result = cli(["validate", "--json"]);
  assert.equal(result.code, 0, result.stderr);
  const parsed = JSON.parse(result.stdout);
  assert.equal(parsed.ok, true);
  assert.ok(parsed.checks.some((check) => check.name === "Secret scan" && check.status === "pass"));
});

test("init, status, claim and evidence gates work end to end", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "hackforge-cli-"));
  try {
    const init = cli(["init", ".", "--problem", "CLI integration test problem", "--name", "cli-test"], { cwd: root });
    assert.equal(init.code, 0, init.stderr);
    assert.ok(existsSync(path.join(root, ".hackforge", "state.json")));

    const status = cli(["status", "--json"], { cwd: root });
    assert.equal(status.code, 0, status.stderr);
    const board = JSON.parse(status.stdout);
    assert.equal(board.project.name, "cli-test");
    assert.equal(board.progress.total, 34);

    const wrongOwner = cli(["claim", "1.1", "--agent", "researcher"], { cwd: root });
    assert.equal(wrongOwner.code, 1);
    assert.match(wrongOwner.stdout + wrongOwner.stderr, /owned by problem-analyst/);

    const claim = cli(["claim", "1.1", "--agent", "problem-analyst"], { cwd: root });
    assert.equal(claim.code, 0, claim.stderr);

    const noEvidence = cli(["complete", "1.1", "--agent", "problem-analyst"], { cwd: root });
    assert.equal(noEvidence.code, 1);

    const complete = cli(
      ["complete", "1.1", "--agent", "problem-analyst", "--evidence", "brief written"],
      { cwd: root },
    );
    assert.equal(complete.code, 0, complete.stderr);
    assert.match(complete.stdout, /COMPLETED 1.1/);

    const next = cli(["next", "--json"], { cwd: root });
    const batches = JSON.parse(next.stdout);
    assert.ok(batches.flat().some((task) => task.id === "1.2"), "research becomes ready after 1.1");

    const brief = await readFile(path.join(root, "PROJECT_BRIEF.md"), "utf8");
    assert.match(brief, /CLI integration test problem/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("init requires a problem statement", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "hackforge-cli-"));
  try {
    const result = cli(["init", "."], { cwd: root });
    assert.equal(result.code, 1);
    assert.match(result.stdout + result.stderr, /PROBLEM_REQUIRED|Provide the hackathon problem/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
