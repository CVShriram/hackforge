import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { timestamp, writeJsonAtomic } from "./lib/fsutil.mjs";
import { scopeSetsOverlap } from "./lib/scope.mjs";
import { STAGES, TASKS, TASKS_BY_ID, validatePlan } from "./stages.mjs";

export const STATE_SCHEMA_VERSION = 1;
export const DEFAULT_MAX_ATTEMPTS = 3;
export const DEFAULT_LEASE_MINUTES = 45;

export class HackforgeError extends Error {
  constructor(message, code = "HACKFORGE_ERROR", details = {}) {
    super(message);
    this.name = "HackforgeError";
    this.code = code;
    this.details = details;
  }
}

export function statePath(root) {
  return path.join(root, ".hackforge", "state.json");
}

export function createState({ problem, name, root, now = timestamp() }) {
  const planErrors = validatePlan();
  if (planErrors.length) throw new HackforgeError(`Invalid delivery plan: ${planErrors.join("; ")}`, "PLAN_INVALID");

  const stages = {};
  for (const stage of STAGES) {
    stages[stage.id] = { id: stage.id, name: stage.name, status: "pending", completedAt: null };
  }

  const tasks = {};
  for (const task of TASKS) {
    tasks[task.id] = {
      id: task.id,
      title: task.title,
      stage: task.stage,
      owner: task.owner,
      deps: [...task.deps],
      scope: [...task.scope],
      outputs: [...task.outputs],
      acceptance: task.acceptance,
      status: "pending",
      attempts: 0,
      maxAttempts: DEFAULT_MAX_ATTEMPTS,
      lease: null,
      evidence: null,
      lastError: null,
      completedAt: null,
    };
  }

  return {
    schemaVersion: STATE_SCHEMA_VERSION,
    project: {
      name: name || "hackathon-project",
      problem: problem || "Not provided",
      root: path.resolve(root),
      createdAt: now,
      updatedAt: now,
    },
    stages,
    tasks,
    history: [{ at: now, event: "state-created", detail: "Initial delivery plan created" }],
    metrics: {
      startedAt: now,
      updatedAt: now,
      claims: 0,
      conflictsPrevented: 0,
      completions: 0,
      failures: 0,
      escalations: 0,
      skipped: 0,
    },
  };
}

export function loadState(root) {
  const file = statePath(root);
  if (!existsSync(file)) {
    throw new HackforgeError(
      `No HACKFORGE state at ${file}. Run "hackforge init <dir> --problem <text>" first.`,
      "STATE_MISSING",
    );
  }
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    throw new HackforgeError(`State file is not valid JSON: ${file} (${error.message})`, "STATE_INVALID");
  }
}

export async function saveState(root, state) {
  const now = timestamp();
  state.project.updatedAt = now;
  state.metrics.updatedAt = now;
  refreshStages(state, now);
  await writeJsonAtomic(statePath(root), state);
  return state;
}

export async function createProjectState(root, options) {
  const state = createState({ ...options, root });
  await saveState(root, state);
  return state;
}

export function expireLeases(state, now = Date.now()) {
  const expired = [];
  for (const task of Object.values(state.tasks)) {
    if (task.lease && Date.parse(task.lease.expiresAt) < now) {
      expired.push({ taskId: task.id, agent: task.lease.agent });
      task.lease = null;
      if (task.status === "in_progress") task.status = "pending";
      pushHistory(state, "lease-expired", `Lease expired for ${task.id}`);
    }
  }
  return expired;
}

export function dependenciesComplete(state, task) {
  return task.deps.every((dep) => state.tasks[dep]?.status === "completed" || state.tasks[dep]?.status === "skipped");
}

export function activeConflicts(state, task, scopes = task.scope) {
  const conflicts = [];
  for (const other of Object.values(state.tasks)) {
    if (other.id === task.id || !other.lease || other.status !== "in_progress") continue;
    const overlap = scopeSetsOverlap(scopes, other.lease.scopes || other.scope);
    if (overlap) {
      conflicts.push({ taskId: other.id, agent: other.lease.agent, left: overlap.a, right: overlap.b });
    }
  }
  return conflicts;
}

export function taskReadiness(state, task, now = Date.now(), scopes = task.scope) {
  if (task.status === "completed") return { ready: false, reason: "completed" };
  if (task.status === "skipped") return { ready: false, reason: "skipped" };
  if (task.status === "blocked" || task.attempts >= task.maxAttempts) {
    return { ready: false, reason: "escalated", attempts: task.attempts };
  }
  if (task.lease && Date.parse(task.lease.expiresAt) >= now) {
    return { ready: false, reason: "leased", lease: task.lease };
  }
  const waiting = task.deps.filter((dep) => !["completed", "skipped"].includes(state.tasks[dep]?.status));
  if (waiting.length) return { ready: false, reason: "dependencies", waiting };
  const conflicts = activeConflicts(state, task, scopes);
  if (conflicts.length) return { ready: false, reason: "file-conflict", conflicts };
  return { ready: true, reason: "ready" };
}

export function readyTasks(state, now = Date.now()) {
  expireLeases(state, now);
  const candidates = Object.values(state.tasks)
    .filter((task) => taskReadiness(state, task, now).ready)
    .sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));

  // Greedy parallel batches: never place two tasks with overlapping scopes together.
  const batches = [];
  const placed = new Set();
  while (placed.size < candidates.length) {
    const batch = [];
    const batchScopes = [];
    for (const task of candidates) {
      if (placed.has(task.id)) continue;
      if (batch.some((other) => scopeSetsOverlap(other.scope, task.scope))) continue;
      batch.push(task);
      batchScopes.push(task.scope);
      placed.add(task.id);
    }
    if (!batch.length) break;
    batches.push(batch);
  }

  return batches.map((batch) =>
    batch.map((task) => ({
      id: task.id,
      title: task.title,
      owner: task.owner,
      stage: task.stage,
      scope: task.scope,
      outputs: task.outputs,
      acceptance: task.acceptance,
      attempts: task.attempts,
      maxAttempts: task.maxAttempts,
    })),
  );
}

export function claimTask(state, taskId, agent, options = {}) {
  const task = state.tasks[taskId];
  if (!task) throw new HackforgeError(`Unknown task: ${taskId}`, "TASK_UNKNOWN");
  if (!agent) throw new HackforgeError("claim requires --agent", "AGENT_REQUIRED");
  if (agent !== task.owner) {
    throw new HackforgeError(
      `Task ${taskId} is owned by ${task.owner}, not ${agent}. The orchestrator must claim with the owner ID.`,
      "OWNER_MISMATCH",
    );
  }

  const now = Date.now();
  const scopes = options.scope?.length ? options.scope : task.scope;
  expireLeases(state, now);
  const readiness = taskReadiness(state, task, now, scopes);
  if (!readiness.ready) {
    if (readiness.reason === "file-conflict") {
      state.metrics.conflictsPrevented += 1;
    }
    throw new HackforgeError(
      `Task ${taskId} is not claimable: ${readiness.reason}${describeBlocker(readiness)}`,
      "TASK_NOT_READY",
      readiness,
    );
  }

  const ttl = Number(options.ttlMinutes ?? DEFAULT_LEASE_MINUTES);
  task.status = "in_progress";
  task.lease = {
    id: `${taskId}-${now}`,
    agent,
    taskId,
    scopes,
    acquiredAt: new Date(now).toISOString(),
    expiresAt: new Date(now + ttl * 60_000).toISOString(),
  };
  task.lastError = null;
  state.metrics.claims += 1;
  pushHistory(state, "task-claimed", `${agent} claimed ${taskId} (${scopes.join(", ")})`);
  return task;
}

export function completeTask(state, taskId, agent, evidence) {
  const task = requireActiveLease(state, taskId, agent);
  if (!evidence || !String(evidence).trim()) {
    throw new HackforgeError(
      `Task ${taskId} needs evidence before completion (command output, file list, or test result).`,
      "EVIDENCE_REQUIRED",
    );
  }
  task.status = "completed";
  task.evidence = String(evidence).trim();
  task.completedAt = timestamp();
  task.lease = null;
  state.metrics.completions += 1;
  pushHistory(state, "task-completed", `${taskId} completed: ${task.evidence.slice(0, 240)}`);
  return task;
}

export function failTask(state, taskId, agent, reason) {
  const task = state.tasks[taskId];
  if (!task) throw new HackforgeError(`Unknown task: ${taskId}`, "TASK_UNKNOWN");
  if (task.lease && task.lease.agent !== agent) {
    throw new HackforgeError(`Task ${taskId} is leased by ${task.lease.agent}`, "LEASE_OWNER_MISMATCH");
  }
  if (!reason || !String(reason).trim()) {
    throw new HackforgeError(`Task ${taskId} failure requires a reason`, "REASON_REQUIRED");
  }
  task.attempts += 1;
  task.lastError = String(reason).trim();
  task.lease = null;
  state.metrics.failures += 1;
  if (task.attempts >= task.maxAttempts) {
    task.status = "blocked";
    state.metrics.escalations += 1;
    pushHistory(state, "task-escalated", `${taskId} hit ${task.attempts}/${task.maxAttempts} attempts: ${task.lastError}`);
  } else {
    task.status = "pending";
    pushHistory(state, "task-failed", `${taskId} attempt ${task.attempts}/${task.maxAttempts}: ${task.lastError}`);
  }
  return task;
}

export function releaseTask(state, taskId, agent) {
  const task = state.tasks[taskId];
  if (!task) throw new HackforgeError(`Unknown task: ${taskId}`, "TASK_UNKNOWN");
  if (!task.lease) return task;
  if (agent && task.lease.agent !== agent) {
    throw new HackforgeError(`Task ${taskId} is leased by ${task.lease.agent}`, "LEASE_OWNER_MISMATCH");
  }
  task.lease = null;
  if (task.status === "in_progress") task.status = "pending";
  pushHistory(state, "lease-released", `Lease released for ${taskId}`);
  return task;
}

export function skipTask(state, taskId, reason, options = {}) {
  if (!options.force) throw new HackforgeError("Skipping a task requires --force", "FORCE_REQUIRED");
  const task = state.tasks[taskId];
  if (!task) throw new HackforgeError(`Unknown task: ${taskId}`, "TASK_UNKNOWN");
  task.status = "skipped";
  task.evidence = `SKIPPED: ${reason}`;
  task.lease = null;
  task.completedAt = timestamp();
  state.metrics.skipped += 1;
  pushHistory(state, "task-skipped", `${taskId} skipped: ${reason}`);
  return task;
}

export function renewLease(state, taskId, agent, ttlMinutes = DEFAULT_LEASE_MINUTES) {
  const task = requireActiveLease(state, taskId, agent);
  task.lease.expiresAt = new Date(Date.now() + Number(ttlMinutes) * 60_000).toISOString();
  pushHistory(state, "lease-renewed", `${taskId} lease renewed for ${ttlMinutes} minutes`);
  return task;
}

function requireActiveLease(state, taskId, agent) {
  const task = state.tasks[taskId];
  if (!task) throw new HackforgeError(`Unknown task: ${taskId}`, "TASK_UNKNOWN");
  if (!task.lease) throw new HackforgeError(`Task ${taskId} has no active lease`, "NO_LEASE");
  if (agent && task.lease.agent !== agent) {
    throw new HackforgeError(`Task ${taskId} is leased by ${task.lease.agent}`, "LEASE_OWNER_MISMATCH");
  }
  if (Date.parse(task.lease.expiresAt) < Date.now()) {
    throw new HackforgeError(`Task ${taskId} lease expired; claim it again`, "LEASE_EXPIRED");
  }
  return task;
}

export function refreshStages(state, now = timestamp()) {
  for (const stage of STAGES) {
    const tasks = Object.values(state.tasks).filter((task) => task.stage === stage.id);
    const completed = tasks.filter((task) => ["completed", "skipped"].includes(task.status)).length;
    const blocked = tasks.some((task) => task.status === "blocked");
    const active = tasks.some((task) => task.status === "in_progress");
    const record = state.stages[stage.id];
    if (completed === tasks.length) {
      record.status = "completed";
      record.completedAt ||= now;
    } else if (blocked) {
      record.status = "blocked";
      record.completedAt = null;
    } else if (active || completed > 0) {
      record.status = "in_progress";
      record.completedAt = null;
    } else {
      record.status = "pending";
      record.completedAt = null;
    }
  }
}

export function progress(state) {
  const tasks = Object.values(state.tasks);
  const count = (status) => tasks.filter((task) => task.status === status).length;
  return {
    total: tasks.length,
    completed: count("completed"),
    skipped: count("skipped"),
    inProgress: count("in_progress"),
    pending: count("pending"),
    blocked: count("blocked"),
    percent: Math.round(((count("completed") + count("skipped")) / tasks.length) * 100),
    stages: Object.values(state.stages),
    metrics: state.metrics,
  };
}

export function conflictsReport(state) {
  const active = Object.values(state.tasks).filter((task) => task.lease && task.status === "in_progress");
  const conflicts = [];
  for (let i = 0; i < active.length; i += 1) {
    for (let j = i + 1; j < active.length; j += 1) {
      const overlap = scopeSetsOverlap(active[i].lease.scopes, active[j].lease.scopes);
      if (overlap) conflicts.push({ a: active[i].id, b: active[j].id, ...overlap });
    }
  }
  return conflicts;
}

function describeBlocker(readiness) {
  if (readiness.reason === "dependencies") return ` (waiting on ${readiness.waiting.join(", ")})`;
  if (readiness.reason === "file-conflict") {
    return ` (${readiness.conflicts.map((c) => `${c.taskId}@${c.agent}:${c.left}~${c.right}`).join(", ")})`;
  }
  if (readiness.reason === "escalated") return ` (${readiness.attempts} attempts exhausted)`;
  if (readiness.reason === "leased") return ` (leased by ${readiness.lease.agent})`;
  return "";
}

function pushHistory(state, event, detail) {
  state.history.push({ at: timestamp(), event, detail });
  if (state.history.length > 500) state.history = state.history.slice(-500);
}

export function taskOrder(a, b) {
  return a.id.localeCompare(b.id, undefined, { numeric: true });
}

export { TASKS_BY_ID };
