import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  claimTask, completeTask, createState, failTask, loadState, progress, readyTasks,
  releaseTask, renewLease, saveState, skipTask,
} from "../src/state.mjs";

function freshState() {
  return createState({ problem: "Test problem", name: "test-project", root: "C:/tmp/hackforge-test" });
}

test("initial ready set starts with the two independent research tasks", () => {
  const state = freshState();
  const batches = readyTasks(state);
  assert.equal(batches[0].length, 2);
  assert.deepEqual(batches[0].map((task) => task.id).sort(), ["1.1", "1.2"]);
  assert.equal(state.tasks["1.3"].status, "pending");
});

test("claim enforces ownership and dependency order", () => {
  const state = freshState();
  assert.throws(() => claimTask(state, "1.1", "researcher"), /owned by problem-analyst/);
  assert.throws(() => claimTask(state, "1.3", "judge-simulator"), /dependencies/);
  const task = claimTask(state, "1.1", "problem-analyst");
  assert.equal(task.status, "in_progress");
  assert.equal(task.lease.agent, "problem-analyst");
  assert.throws(() => claimTask(state, "1.1", "problem-analyst"), /not claimable/);
});

test("parallel tasks with disjoint scopes can be claimed together", () => {
  const state = freshState();
  claimTask(state, "1.1", "problem-analyst");
  claimTask(state, "1.2", "researcher");
  const leases = Object.values(state.tasks).filter((task) => task.lease);
  assert.equal(leases.length, 2);
});

test("overlapping write scopes are blocked and counted", () => {
  const state = freshState();
  claimTask(state, "1.1", "problem-analyst", { scope: ["docs/shared/"] });
  assert.throws(
    () => claimTask(state, "1.2", "researcher", { scope: ["docs/shared/"] }),
    /file-conflict/,
  );
  assert.equal(state.metrics.conflictsPrevented, 1);
});

test("completion requires evidence and unlocks dependents", () => {
  const state = freshState();
  claimTask(state, "1.1", "problem-analyst");
  assert.throws(() => completeTask(state, "1.1", "problem-analyst", ""), /evidence/);
  completeTask(state, "1.1", "problem-analyst", "docs/analysis/problem/PROBLEM_BRIEF.md written");
  claimTask(state, "1.2", "researcher");
  completeTask(state, "1.2", "researcher", "docs/analysis/research/RESEARCH.md written");
  assert.equal(state.tasks["1.3"].status, "pending");
  assert.ok(readyTasks(state).flat().some((task) => task.id === "1.3"));
  assert.equal(progress(state).completed, 2);
});

test("expired leases are recoverable", () => {
  const state = freshState();
  claimTask(state, "1.1", "problem-analyst");
  state.tasks["1.1"].lease.expiresAt = new Date(Date.now() - 1000).toISOString();
  const batches = readyTasks(state);
  assert.ok(batches.flat().some((task) => task.id === "1.1"));
  assert.equal(state.tasks["1.1"].status, "pending");
});

test("repair attempts are limited and escalate instead of looping forever", () => {
  const state = freshState();
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    claimTask(state, "1.1", "problem-analyst");
    failTask(state, "1.1", "problem-analyst", `failure ${attempt}`);
  }
  assert.equal(state.tasks["1.1"].status, "blocked");
  assert.equal(state.metrics.escalations, 1);
  assert.throws(() => claimTask(state, "1.1", "problem-analyst"), /escalated/);
});

test("release and renew operate on the active lease", () => {
  const state = freshState();
  claimTask(state, "1.1", "problem-analyst", { ttlMinutes: 1 });
  const renewed = renewLease(state, "1.1", "problem-analyst", 30);
  assert.ok(Date.parse(renewed.lease.expiresAt) > Date.now() + 20 * 60_000);
  releaseTask(state, "1.1", "problem-analyst");
  assert.equal(state.tasks["1.1"].status, "pending");
});

test("skipping requires force and is auditable", () => {
  const state = freshState();
  assert.throws(() => skipTask(state, "11.2", "no time"), /force/);
  const task = skipTask(state, "11.2", "no time", { force: true });
  assert.equal(task.status, "skipped");
  assert.match(task.evidence, /SKIPPED/);
  assert.equal(state.metrics.skipped, 1);
});

test("state persists atomically and reloads", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "hackforge-state-"));
  try {
    const state = createState({ problem: "Persist me", name: "persist", root });
    claimTask(state, "1.1", "problem-analyst");
    await saveState(root, state);
    const loaded = await loadState(root);
    assert.equal(loaded.project.problem, "Persist me");
    assert.equal(loaded.tasks["1.1"].status, "in_progress");
    completeTask(loaded, "1.1", "problem-analyst", "artifact exists");
    await saveState(root, loaded);
    const reloaded = await loadState(root);
    assert.equal(reloaded.tasks["1.1"].status, "completed");
    assert.equal(reloaded.history.at(-1).event, "task-completed");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
