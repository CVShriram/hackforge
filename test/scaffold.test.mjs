import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { scaffoldProject } from "../src/scaffold.mjs";
import { loadState } from "../src/state.mjs";

const MEMORY_FILES = [
  "PROJECT_BRIEF.md", "PROJECT_STATE.md", "ROADMAP.md", "ARCHITECTURE.md",
  "API_CONTRACTS.md", "DATABASE_SCHEMA.md", "DECISIONS.md", "TEST_REPORT.md",
  "DEPLOYMENT.md",
];

test("scaffolds a complete, dependency-aware workspace", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "hackforge-scaffold-"));
  try {
    const result = await scaffoldProject(root, {
      problem: "Help students find lost items on campus.",
      name: "lost-and-found",
    });
    for (const file of MEMORY_FILES) {
      assert.ok(existsSync(path.join(root, file)), `${file} exists`);
      const text = await readFile(path.join(root, file), "utf8");
      assert.ok(!text.includes("{{"), `${file} has no unresolved placeholders`);
    }
    const brief = await readFile(path.join(root, "PROJECT_BRIEF.md"), "utf8");
    assert.match(brief, /lost items/);
    assert.ok(existsSync(path.join(root, "AGENTS.md")));
    assert.ok(existsSync(path.join(root, ".hackforge", "state.json")));
    const state = await loadState(root);
    assert.equal(Object.keys(state.tasks).length, 34);
    assert.equal(state.project.name, "lost-and-found");
    assert.ok(result.created.includes("PROJECT_STATE.md"));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("refuses to overwrite an initialized project without --force", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "hackforge-scaffold-"));
  try {
    await scaffoldProject(root, { problem: "First problem" });
    await assert.rejects(() => scaffoldProject(root, { problem: "Second problem" }), /already initialized/);
    await scaffoldProject(root, { problem: "Second problem", force: true });
    const brief = await readFile(path.join(root, "PROJECT_BRIEF.md"), "utf8");
    assert.match(brief, /Second problem/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("appends HACKFORGE guidance to an existing AGENTS.md without duplicating it", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "hackforge-scaffold-"));
  try {
    const { writeFile } = await import("node:fs/promises");
    await writeFile(path.join(root, "AGENTS.md"), "# Existing rules\n\n- Keep it simple.\n", "utf8");
    await scaffoldProject(root, { problem: "Test" });
    const text = await readFile(path.join(root, "AGENTS.md"), "utf8");
    assert.match(text, /Existing rules/);
    assert.equal(text.match(/HACKFORGE:WORKFLOW/g).length, 1);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
