import test from "node:test";
import assert from "node:assert/strict";
import {
  collectNumbers, findAgentLaunches, nestedEnv, parseEvents, resolveModel, SPECIALIST_IDS,
} from "../src/lib/process.mjs";

test("parseEvents parses JSONL and keeps non-JSON lines raw", () => {
  const input = [
    '{"type":"step_start"}',
    "not json",
    "",
    '{"type":"text","text":"hello"}',
  ].join("\n");
  const { events, raw } = parseEvents(input);
  assert.equal(events.length, 2);
  assert.deepEqual(raw, ["not json"]);
});

test("findAgentLaunches reads the subagent_type argument of a tool part", () => {
  const events = [
    { type: "tool_use", part: { tool: "subagent", state: { input: { subagent_type: "problem-analyst" } } } },
  ];
  assert.deepEqual(findAgentLaunches(events), ["problem-analyst"]);
});

test("findAgentLaunches reads agent and subagent fields", () => {
  const events = [
    { agent: "researcher" },
    { session: { subagent: "qa-engineer" } },
    { data: { input: { agent: "code-reviewer" } } },
  ];
  assert.deepEqual(findAgentLaunches(events).sort(), ["code-reviewer", "qa-engineer", "researcher"]);
});

test("findAgentLaunches ignores unknown agents and deduplicates", () => {
  const events = [
    { agent: "build" },
    { agent: "problem-analyst" },
    { agent: "problem-analyst" },
  ];
  assert.deepEqual(findAgentLaunches(events), ["problem-analyst"]);
});

test("every specialist id is a distinct known role", () => {
  assert.equal(SPECIALIST_IDS.length, 21);
  assert.equal(new Set(SPECIALIST_IDS).size, 21);
  assert.ok(SPECIALIST_IDS.includes("pitch-agent"));
});

test("collectNumbers sums nested usage keys", () => {
  const event = { usage: { inputTokens: 10, outputTokens: 5, nested: { totalTokens: 15 } } };
  const found = collectNumbers(event, ["inputTokens", "outputTokens", "totalTokens"]);
  const totals = Object.fromEntries(found.map((entry) => [entry.key, entry.value]));
  assert.deepEqual(totals, { inputTokens: 10, outputTokens: 5, totalTokens: 15 });
});

test("nestedEnv strips inherited OPENCODE_* variables but keeps extras", () => {
  const saved = {
    OPENCODE: process.env.OPENCODE,
    OPENCODE_CLIENT: process.env.OPENCODE_CLIENT,
    OPENCODE_SESSION_ID: process.env.OPENCODE_SESSION_ID,
    HACKFORGE_MODEL: process.env.HACKFORGE_MODEL,
  };
  process.env.OPENCODE = "1";
  process.env.OPENCODE_CLIENT = "desktop";
  process.env.OPENCODE_SESSION_ID = "ses_test";
  try {
    const env = nestedEnv({ HACKFORGE_TEST: "1" });
    assert.equal(env.OPENCODE, undefined);
    assert.equal(env.OPENCODE_CLIENT, undefined);
    assert.equal(env.OPENCODE_SESSION_ID, undefined);
    assert.equal(env.HACKFORGE_TEST, "1");
    const pathKey = Object.keys(env).find((key) => key.toLowerCase() === "path");
    assert.equal(env[pathKey], process.env[pathKey]);
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test("nestedEnv keeps an explicit service password", () => {
  const env = nestedEnv({ OPENCODE_PASSWORD: "secret-value" });
  assert.equal(env.OPENCODE_PASSWORD, "secret-value");
});

test("resolveModel prefers an explicit choice, then HACKFORGE_MODEL", () => {
  const saved = process.env.HACKFORGE_MODEL;
  try {
    assert.equal(resolveModel("ignored", "provider/model#high"), "provider/model#high");
    process.env.HACKFORGE_MODEL = "provider/from-env";
    assert.equal(resolveModel("ignored"), "provider/from-env");
  } finally {
    if (saved === undefined) delete process.env.HACKFORGE_MODEL;
    else process.env.HACKFORGE_MODEL = saved;
  }
});


