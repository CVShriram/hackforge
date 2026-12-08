import { spawn, spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const isWindows = process.platform === "win32";

/**
 * Read the password for the running OpenCode background service, if one exists.
 * The desktop CLI stores it in ~/.config/opencode/service.json.
 */
export function servicePassword() {
  try {
    const file = path.join(os.homedir(), ".config", "opencode", "service.json");
    const parsed = JSON.parse(readFileSync(file, "utf8"));
    return typeof parsed.password === "string" ? parsed.password : null;
  } catch {
    return null;
  }
}

/**
 * Build an environment for a nested OpenCode run.
 *
 * When HACKFORGE itself is launched from inside OpenCode, the parent process
 * exports OPENCODE*, including OPENCODE_SESSION_ID and OPENCODE_CLIENT. Passing
 * those to a child CLI makes it try to attach to the parent's client/session
 * instead of starting a normal run, which can hang forever. Strip them, but
 * keep credentials the child needs to reach the background service.
 */
export function nestedEnv(extra = {}) {
  const env = { ...process.env, ...extra };
  const keep = /^OPENCODE_(PASSWORD|BIN)$/i;
  for (const key of Object.keys(env)) {
    if (/^OPENCODE/i.test(key) && !keep.test(key)) delete env[key];
  }
  if (!env.OPENCODE_PASSWORD) {
    const password = servicePassword();
    if (password) env.OPENCODE_PASSWORD = password;
  }
  return env;
}

/**
 * Resolve a model id for a nested run.
 *
 * The background service has no default model, so `opencode run` without
 * `--model` waits forever. Prefer an explicit choice, then the first model the
 * CLI reports, so scripted runs stay non-interactive.
 */
export function resolveModel(command, preferred) {
  const explicit = preferred || process.env.HACKFORGE_MODEL;
  if (explicit) return explicit;
  if (!command) return null;
  const result = spawnSync(command, ["models"], { encoding: "utf8", windowsHide: true, timeout: 30_000 });
  if (result.status !== 0) return null;
  return (
    `${result.stdout}`
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find((line) => line && /^[^/\s]+\/[^\s]+$/.test(line)) || null
  );
}

export function locateOpenCode() {
  if (process.env.OPENCODE_BIN && existsSync(process.env.OPENCODE_BIN)) {
    return { command: process.env.OPENCODE_BIN, source: "OPENCODE_BIN" };
  }

  const which = spawnSync(isWindows ? "where.exe" : "which", ["opencode"], {
    encoding: "utf8",
    windowsHide: true,
  });
  if (which.status === 0) {
    const first = which.stdout.split(/\r?\n/).map((line) => line.trim()).find(Boolean);
    if (first) return { command: first, source: "PATH" };
  }

  if (isWindows) {
    const roots = [
      process.env.APPDATA && path.join(process.env.APPDATA, "ai.opencode.desktop", "cli"),
      process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "Programs", "@opencode-aidesktop"),
      process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "opencode"),
    ].filter(Boolean);

    for (const root of roots) {
      if (!existsSync(root)) continue;
      const candidates = [];
      for (const entry of readdirSync(root, { withFileTypes: true })) {
        if (entry.isDirectory()) {
          for (const name of ["opencode-cli.exe", "opencode.exe"]) {
            const candidate = path.join(root, entry.name, name);
            if (existsSync(candidate)) candidates.push(candidate);
          }
        } else if (entry.name === "opencode-cli.exe" || entry.name === "opencode.exe") {
          candidates.push(path.join(root, entry.name));
        }
      }
      if (candidates.length) {
        candidates.sort();
        return { command: candidates[candidates.length - 1], source: "desktop-install" };
      }
    }
  }

  return { command: null, source: "not-found" };
}

export function versionOf(command) {
  const result = spawnSync(command, ["--version"], { encoding: "utf8", windowsHide: true, timeout: 20_000 });
  if (result.status !== 0) return null;
  const match = `${result.stdout}${result.stderr}`.match(/v?(\d+\.\d+\.\d+)/);
  return match ? match[1] : null;
}

export function run(command, args, options = {}) {
  return new Promise((resolve) => {
    const started = Date.now();
    const child = spawn(command, args, {
      cwd: options.cwd,
      env: { ...process.env, ...options.env },
      shell: false,
      windowsHide: true,
      // `opencode run` reads piped stdin as extra message input. A spawned
      // child with an open stdin pipe never sees EOF, so the run hangs.
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    let timedOut = false;

    const timer = options.timeoutMs
      ? setTimeout(() => {
          timedOut = true;
          child.kill("SIGTERM");
          setTimeout(() => child.kill("SIGKILL"), 5000).unref?.();
        }, options.timeoutMs)
      : null;
    timer?.unref?.();

    child.stdout.on("data", (chunk) => {
      const text = chunk.toString();
      stdout += text;
      options.onStdout?.(text);
    });
    child.stderr.on("data", (chunk) => {
      const text = chunk.toString();
      stderr += text;
      options.onStderr?.(text);
    });
    child.on("error", (error) => {
      if (timer) clearTimeout(timer);
      resolve({ code: null, signal: null, stdout, stderr: `${stderr}${error.message}`, timedOut, durationMs: Date.now() - started });
    });
    child.on("close", (code, signal) => {
      if (timer) clearTimeout(timer);
      resolve({ code, signal, stdout, stderr, timedOut, durationMs: Date.now() - started });
    });
  });
}

/** Parse `opencode run --format json` output into events. Non-JSON lines are kept as raw. */
export function parseEvents(stdout) {
  const events = [];
  const raw = [];
  for (const line of stdout.split(/\r?\n/)) {
    if (!line.trim()) continue;
    try {
      events.push(JSON.parse(line));
    } catch {
      raw.push(line);
    }
  }
  return { events, raw };
}

/** Walk an event tree and collect key names of interest. */
export function collectNumbers(event, keys) {
  const found = [];
  const wanted = new Set(keys);
  function walk(value, trail) {
    if (!value || typeof value !== "object") return;
    for (const [key, child] of Object.entries(value)) {
      if (wanted.has(key) && typeof child === "number") found.push({ key, value: child, trail: trail.concat(key).join(".") });
      if (typeof child === "object") walk(child, trail.concat(key));
    }
  }
  walk(event, []);
  return found;
}

export const SPECIALIST_IDS = [
  "problem-analyst", "researcher", "innovation-agent", "judge-simulator",
  "product-manager", "system-architect", "ui-ux-designer", "frontend-architect",
  "backend-architect", "database-engineer", "frontend-developer", "backend-developer",
  "ai-ml-engineer", "integration-engineer", "qa-engineer", "debugging-engineer",
  "security-engineer", "code-reviewer", "devops-engineer", "deployment-engineer",
  "pitch-agent",
];

/**
 * Find specialist subagent launches in a `run --format json` event stream.
 *
 * The exact JSON shape is not a stable public contract, so we look for an
 * expected agent id in the fields that a tool-use or session event can carry.
 * Matching only known specialist ids keeps this conservative.
 */
export function findAgentLaunches(events) {
  const targets = new Set(SPECIALIST_IDS);
  const launches = new Set();
  const candidateKeys = new Set([
    "agent", "subagent", "subagent_type", "subagentType",
    "subagent_id", "subagentID", "agent_id", "agentID", "agentName",
  ]);

  const note = (value) => {
    if (typeof value === "string" && targets.has(value)) launches.add(value);
  };

  function inspect(container) {
    if (!container || typeof container !== "object") return;
    for (const key of candidateKeys) note(container[key]);
    // tool-use parts often nest the real arguments under state.input or input
    const args = container.state?.input || container.input || container.args;
    if (args && typeof args === "object") {
      for (const key of candidateKeys) note(args[key]);
    }
  }

  function walk(value) {
    if (!value || typeof value !== "object") return;
    inspect(value);
    for (const child of Object.values(value)) walk(child);
  }

  for (const event of events) walk(event);
  return [...launches];
}
