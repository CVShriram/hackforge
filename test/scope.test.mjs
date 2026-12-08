import test from "node:test";
import assert from "node:assert/strict";
import { normalizeScope, scopesOverlap, scopeSetsOverlap } from "../src/lib/scope.mjs";

test("normalizes Windows and relative scopes", () => {
  assert.equal(normalizeScope(".\\src\\server\\"), "src/server/");
  assert.equal(normalizeScope("./docs/api"), "docs/api");
});

test("detects identical, nested and directory overlaps", () => {
  assert.equal(scopesOverlap("src/", "src/"), true);
  assert.equal(scopesOverlap("src/", "src/server/"), true);
  assert.equal(scopesOverlap("src/server/", "src/"), true);
  assert.equal(scopesOverlap("docs/api/API_CONTRACTS.md", "docs/api/"), true);
  assert.equal(scopesOverlap("frontend/", "backend/"), false);
  assert.equal(scopesOverlap("docs/a/", "docs/b/"), false);
});

test("handles glob scopes conservatively", () => {
  assert.equal(scopesOverlap("src/**", "src/auth/login.ts"), true);
  assert.equal(scopesOverlap("src/**", "test/auth.test.ts"), false);
});

test("scope set intersection returns the conflicting pair", () => {
  const result = scopeSetsOverlap(["backend/", "ai/"], ["frontend/", "ai/models/"]);
  assert.deepEqual(result, { a: "ai/", b: "ai/models/" });
  assert.equal(scopeSetsOverlap(["backend/"], ["frontend/"]), null);
});
