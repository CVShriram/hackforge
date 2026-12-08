import test from "node:test";
import assert from "node:assert/strict";
import { parseFrontmatter } from "../src/lib/frontmatter.mjs";
import { parseJsonc, stripJsonComments } from "../src/lib/jsonc.mjs";

test("parses scalar frontmatter and body", () => {
  const { data, body } = parseFrontmatter(`---
description: Reviews "changes" for bugs
mode: subagent
steps: 8
hidden: false
---
# Role
Do the work.`);
  assert.equal(data.description, 'Reviews "changes" for bugs');
  assert.equal(data.mode, "subagent");
  assert.equal(data.steps, 8);
  assert.equal(data.hidden, false);
  assert.match(body, /# Role/);
});

test("parses scalar lists", () => {
  const { data } = parseFrontmatter(`---
name: Test
tags:
  - alpha
  - beta
---
Body`);
  assert.deepEqual(data.tags, ["alpha", "beta"]);
});

test("rejects unterminated frontmatter", () => {
  assert.throws(() => parseFrontmatter("---\nname: broken\n"), /Unterminated/);
});

test("JSONC keeps URLs intact while removing comments", () => {
  const input = `{
    // schema comment
    "$schema": "https://opencode.ai/config.json",
    /* block
       comment */
    "url": "https://example.com/a//b",
    "n": 1
  }`;
  assert.equal(stripJsonComments(input).includes("https://example.com/a//b"), true);
  const parsed = parseJsonc(input, "test.jsonc");
  assert.equal(parsed.$schema, "https://opencode.ai/config.json");
  assert.equal(parsed.url, "https://example.com/a//b");
  assert.equal(parsed.n, 1);
});
