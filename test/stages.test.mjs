import test from "node:test";
import assert from "node:assert/strict";
import {
  AGENT_IDS, AGENT_ROLES, STAGES, TASKS, TASKS_BY_ID, dependencyBatches, validatePlan,
} from "../src/stages.mjs";


test("delivery plan is internally valid", () => {
  assert.deepEqual(validatePlan(), []);
  assert.equal(STAGES.length, 11);
  assert.equal(TASKS.length, 34);
  assert.equal(new Set(TASKS.map((task) => task.id)).size, TASKS.length);
});

test("every task has a known owner, scope and acceptance gate", () => {
  for (const task of TASKS) {
    assert.ok(AGENT_IDS.includes(task.owner), `${task.id} owner`);
    assert.ok(task.scope.length > 0, `${task.id} scope`);
    assert.ok(task.acceptance && task.acceptance.length > 20, `${task.id} acceptance`);
    assert.ok(task.outputs.length > 0, `${task.id} outputs`);
  }
});

test("agent roster contains the chief orchestrator and all listed specialists", () => {
  // The brief says "20 specialists" but lists 21 named roles. All 21 are kept.
  assert.equal(AGENT_ROLES.length, 22);
  assert.equal(AGENT_ROLES.filter((role) => role.mode === "primary").length, 1);
  assert.equal(AGENT_ROLES.filter((role) => role.mode === "subagent").length, 21);
  assert.equal(new Set(AGENT_IDS).size, 22);
});

test("topological batches cover every task exactly once", () => {
  const batches = dependencyBatches();
  const flat = batches.flat();
  assert.equal(flat.length, TASKS.length);
  assert.equal(new Set(flat).size, TASKS.length);
  for (const batch of batches) {
    for (const id of batch) {
      for (const dep of TASKS_BY_ID[id].deps) {
        assert.ok(!batch.includes(dep), `${id} cannot run in the same batch as dependency ${dep}`);
      }
    }
  }
});

test("independent research and build lanes can run in parallel", () => {
  const batches = dependencyBatches();
  const batchOf = (id) => batches.findIndex((batch) => batch.includes(id));
  assert.equal(batchOf("1.1"), batchOf("1.2"), "problem analysis and research should start together");
  assert.equal(batchOf("9.1"), batchOf("9.2"), "security and code review should run together");
  assert.equal(batchOf("10.1"), batchOf("10.2"), "CI and containerization should run together");

  // Backend starts one slot after frontend because its API contract depends on the
  // database, but both are still in flight before integration begins.
  assert.ok(batchOf("5.1") < batchOf("5.3"), "backend starts before integration");
  assert.ok(batchOf("5.2") < batchOf("5.3"), "frontend starts before integration");
  assert.ok(
    !TASKS_BY_ID["5.1"].deps.includes("5.2") && !TASKS_BY_ID["5.2"].deps.includes("5.1"),
    "backend and frontend have no dependency on each other",
  );
});

test("cycle detection rejects an invalid graph", () => {
  const broken = [
    { id: "A", owner: "researcher", deps: ["B"], scope: ["a/"], outputs: ["a"] },
    { id: "B", owner: "researcher", deps: ["A"], scope: ["b/"], outputs: ["b"] },
  ];
  assert.match(validatePlan(broken).join(" "), /cycle/i);
});
