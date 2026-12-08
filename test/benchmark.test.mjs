import test from "node:test";
import assert from "node:assert/strict";
import { extractUsage, renderBenchmarkSummary } from "../src/benchmark.mjs";

test("extractUsage sums OpenCode V2 step tokens and cost", () => {
  const events = [
    {
      type: "step_finish",
      part: { cost: 0.01, tokens: { input: 100, output: 20, reasoning: 5, cache: { read: 30, write: 0 } } },
    },
    {
      type: "step_finish",
      part: { cost: 0.02, tokens: { input: 50, output: 10, reasoning: 0, cache: { read: 0, write: 0 } } },
    },
  ];
  const usage = extractUsage(events);
  assert.equal(usage.inputTokens, 150);
  assert.equal(usage.outputTokens, 30);
  assert.equal(usage.reasoningTokens, 5);
  assert.equal(usage.totalTokens, 185);
  assert.equal(usage.cacheReadTokens, 30);
  assert.ok(Math.abs(usage.cost - 0.03) < 1e-9);
});

test("extractUsage also reads flat token counters", () => {
  const usage = extractUsage([{ usage: { inputTokens: 7, outputTokens: 3, totalTokens: 10 } }]);
  assert.deepEqual(usage, { inputTokens: 7, outputTokens: 3, totalTokens: 10 });
});

test("extractUsage returns null when the stream reports nothing", () => {
  assert.equal(extractUsage([{ type: "text", part: {} }]), null);
});

test("renderBenchmarkSummary marks unmeasured values as em dashes", () => {
  const markdown = renderBenchmarkSummary({
    runId: "run-1",
    profile: "plan",
    profileDescription: "planning only",
    caveat: "observed only",
    results: [
      {
        problem: { title: "Example" },
        durationSeconds: 3,
        planCompleted: true,
        mvpProduced: null,
        tasks: null,
        agentLaunches: [],
        usage: null,
        exitCode: 0,
        rawLog: "log.jsonl",
        notes: [],
      },
    ],
  });
  assert.match(markdown, /\| Example \| 3 \| yes \| — \| — \| none detected \| — \| — \| 0 \|/);
});
