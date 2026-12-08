import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  EXPECTED_SKILLS, REQUIRED_AGENT_SECTIONS, repoRoot, scanSecrets, validateRepository,
} from "../src/validate.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("the shipped repository passes full validation", async () => {
  const result = await validateRepository(ROOT);
  assert.deepEqual(result.errors, []);
  assert.equal(result.ok, true);
  assert.ok(result.checks.length >= 8);
});

test("every expected skill is present and required agent sections are declared", async () => {
  assert.equal(EXPECTED_SKILLS.length, 11);
  assert.ok(REQUIRED_AGENT_SECTIONS.includes("verification"));
  assert.ok(REQUIRED_AGENT_SECTIONS.includes("error handling"));
});

test("secret scan catches a realistic token and ignores examples", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "hackforge-secret-"));
  try {
    // Build the token at runtime so the repository's own secret scan does not
    // flag this test fixture as a real credential.
    const fakeToken = "ghp_" + "123456789012345678901234567890123456";
    await writeFile(
      path.join(dir, "leak.txt"),
      `token=${fakeToken}\n`,
      "utf8",
    );
    await writeFile(
      path.join(dir, "safe.txt"),
      "token=ghp_EXAMPLE_NOT_A_REAL_TOKEN\n# AKIA[0-9A-Z]{16} in documentation\n",
      "utf8",
    );
    const findings = await scanSecrets(dir);
    assert.ok(findings.some((finding) => finding.file === "leak.txt" && finding.rule === "github-token"));
    assert.ok(!findings.some((finding) => finding.file === "safe.txt"));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("validation fails when an agent is missing", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "hackforge-invalid-"));
  try {
    const result = await validateRepository(dir);
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((error) => error.includes("Agent inventory")));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("repoRoot resolves to the repository containing src/", () => {
  assert.equal(path.resolve(repoRoot()), ROOT);
});
