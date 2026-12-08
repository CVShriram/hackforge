/**
 * HACKFORGE delivery plan.
 *
 * This is a real dependency graph, not documentation: the CLI uses it to decide
 * which tasks are ready, which tasks may run in parallel, and which files each
 * task is allowed to touch. Owners are agent IDs from .opencode/agents.
 */

export const STAGES = [
  {
    id: "S1",
    number: 1,
    name: "Problem Intelligence",
    goal: "Understand the problem, users, constraints, judging rubric and existing landscape.",
    exit: "Problem brief, research dossier and success metrics exist and are evidence-backed.",
  },
  {
    id: "S2",
    number: 2,
    name: "Research and Idea Selection",
    goal: "Generate differentiated ideas and select one with an explicit, scored decision.",
    exit: "At least 10 ideas, weighted evaluation, and a signed-off decision record.",
  },
  {
    id: "S3",
    number: 3,
    name: "Product Planning and MVP",
    goal: "Convert the selected idea into a demo-first MVP with testable acceptance criteria.",
    exit: "Project brief, roadmap and acceptance criteria are frozen for the build.",
  },
  {
    id: "S4",
    number: 4,
    name: "Architecture and Database Design",
    goal: "Design the system, data model, API contracts, UI flows and frontend structure.",
    exit: "Architecture, schema, API, UI and frontend documents agree with each other.",
  },
  {
    id: "S5",
    number: 5,
    name: "Frontend and Backend Implementation",
    goal: "Build the working product in parallel where write scopes do not overlap.",
    exit: "Frontend and backend run locally and implement every MVP acceptance criterion.",
  },
  {
    id: "S6",
    number: 6,
    name: "AI and API Integration",
    goal: "Add the AI capability and third-party integrations that create the demo wow-factor.",
    exit: "Integrations work with real credentials, safe fallbacks and documented limits.",
  },
  {
    id: "S7",
    number: 7,
    name: "Automated Testing",
    goal: "Prove the product works with reproducible automated tests and honest reports.",
    exit: "Test suite executes, failures are recorded verbatim, and coverage of demo paths is explicit.",
  },
  {
    id: "S8",
    number: 8,
    name: "Debugging and Repair",
    goal: "Reproduce, root-cause, minimally fix, and regression-test every blocking defect.",
    exit: "No unresolved P0/P1 defect, or escalation is recorded with evidence.",
  },
  {
    id: "S9",
    number: 9,
    name: "Security and Code Review",
    goal: "Find and fix exploitable issues, secret leaks and maintainability problems.",
    exit: "Security and review reports exist; blocking findings are fixed and re-tested.",
  },
  {
    id: "S10",
    number: 10,
    name: "Deployment and Verification",
    goal: "Ship a reproducible deployment with health checks and a verified public URL.",
    exit: "Deployment verification records HTTP status, health check and demo smoke test.",
  },
  {
    id: "S11",
    number: 11,
    name: "Pitch and Demo Preparation",
    goal: "Turn the working product into a compelling 3-minute story and demo script.",
    exit: "Pitch deck, demo script, README and backup plan are complete.",
  },
];

export const TASKS = [
  {
    id: "1.1",
    stage: "S1",
    title: "Analyze the problem statement",
    owner: "problem-analyst",
    deps: [],
    scope: ["docs/analysis/problem/"],
    outputs: ["docs/analysis/problem/PROBLEM_BRIEF.md"],
    acceptance:
      "Users, pain, constraints, judging criteria, demo surface, risks and unknowns are documented; facts and assumptions are separated.",
  },
  {
    id: "1.2",
    stage: "S1",
    title: "Research comparable solutions and available building blocks",
    owner: "researcher",
    deps: [],
    scope: ["docs/analysis/research/"],
    outputs: ["docs/analysis/research/RESEARCH.md"],
    acceptance:
      "At least five comparables, their gaps, reusable APIs/datasets, and source URLs are recorded with dates.",
  },
  {
    id: "1.3",
    stage: "S1",
    title: "Define measurable success and judging metrics",
    owner: "judge-simulator",
    deps: ["1.1", "1.2"],
    scope: ["docs/analysis/metrics/"],
    outputs: ["docs/analysis/metrics/SUCCESS_METRICS.md"],
    acceptance:
      "Every rubric dimension maps to a measurable demo check with a pass threshold and a cut line.",
  },
  {
    id: "2.1",
    stage: "S2",
    title: "Generate differentiated solution ideas",
    owner: "innovation-agent",
    deps: ["1.1", "1.2"],
    scope: ["docs/analysis/ideas/"],
    outputs: ["docs/analysis/ideas/IDEAS.md"],
    acceptance:
      "At least 10 ideas across at least 3 angles, each with novelty, feasibility, demo value and risk.",
  },
  {
    id: "2.2",
    stage: "S2",
    title: "Score and red-team the ideas",
    owner: "judge-simulator",
    deps: ["2.1"],
    scope: ["docs/analysis/evaluation/"],
    outputs: ["docs/analysis/evaluation/IDEA_EVALUATION.md"],
    acceptance:
      "Weighted scoring, adversarial critique, and a ranked top three with explicit rationale.",
  },
  {
    id: "2.3",
    stage: "S2",
    title: "Select the solution and record the decision",
    owner: "product-manager",
    deps: ["2.2"],
    scope: ["DECISIONS.md"],
    outputs: ["DECISIONS.md"],
    acceptance:
      "Decision record names the selected idea, alternatives, tradeoffs, risks and the trigger to revisit.",
  },
  {
    id: "3.1",
    stage: "S3",
    title: "Define the demo-first MVP and roadmap",
    owner: "product-manager",
    deps: ["2.3"],
    scope: ["PROJECT_BRIEF.md", "ROADMAP.md"],
    outputs: ["PROJECT_BRIEF.md", "ROADMAP.md"],
    acceptance:
      "One-sentence pitch, target user, three to five MVP capabilities, non-goals, demo path and timebox.",
  },
  {
    id: "3.2",
    stage: "S3",
    title: "Write testable acceptance criteria",
    owner: "product-manager",
    deps: ["3.1"],
    scope: ["docs/product/acceptance/"],
    outputs: ["docs/product/acceptance/ACCEPTANCE.md"],
    acceptance:
      "Every MVP capability has Given/When/Then criteria; demo-critical and stretch scope are separated.",
  },
  {
    id: "4.1",
    stage: "S4",
    title: "Design the system architecture",
    owner: "system-architect",
    deps: ["3.2"],
    scope: ["ARCHITECTURE.md", "docs/architecture/"],
    outputs: ["ARCHITECTURE.md"],
    acceptance:
      "Context, components, data flow, trust boundaries, failure modes and technology choices are documented.",
  },
  {
    id: "4.2",
    stage: "S4",
    title: "Design the database and persistence layer",
    owner: "database-engineer",
    deps: ["4.1"],
    scope: ["DATABASE_SCHEMA.md", "docs/database/"],
    outputs: ["DATABASE_SCHEMA.md"],
    acceptance:
      "Entities, relationships, indexes, migrations, seed data and data retention/privacy are specified.",
  },
  {
    id: "4.3",
    stage: "S4",
    title: "Design UI flows and the design system",
    owner: "ui-ux-designer",
    deps: ["3.2"],
    scope: ["docs/design/"],
    outputs: ["docs/design/UI_UX.md"],
    acceptance:
      "User journeys, wireframes, component inventory, accessibility and empty/loading/error states are covered.",
  },
  {
    id: "4.4",
    stage: "S4",
    title: "Define API contracts",
    owner: "backend-architect",
    deps: ["4.1", "4.2"],
    scope: ["API_CONTRACTS.md", "docs/api/"],
    outputs: ["API_CONTRACTS.md"],
    acceptance:
      "Endpoints, request/response schemas, auth, errors, idempotency and versioning are specified.",
  },
  {
    id: "4.5",
    stage: "S4",
    title: "Define the frontend architecture",
    owner: "frontend-architect",
    deps: ["4.1", "4.3"],
    scope: ["docs/architecture/frontend/"],
    outputs: ["docs/architecture/frontend/FRONTEND_ARCH.md"],
    acceptance:
      "Routes, state model, data fetching, component boundaries and build/test commands are specified.",
  },
  {
    id: "5.1",
    stage: "S5",
    title: "Implement the backend core",
    owner: "backend-developer",
    deps: ["4.2", "4.4"],
    scope: ["backend/"],
    outputs: ["backend/"],
    acceptance:
      "API starts locally, implements MVP endpoints, validates input and returns documented error shapes.",
  },
  {
    id: "5.2",
    stage: "S5",
    title: "Implement the frontend core",
    owner: "frontend-developer",
    deps: ["4.3", "4.5"],
    scope: ["frontend/"],
    outputs: ["frontend/"],
    acceptance:
      "Primary user journey works in a browser, including loading, empty, error and success states.",
  },
  {
    id: "5.3",
    stage: "S5",
    title: "Connect frontend and backend end to end",
    owner: "integration-engineer",
    deps: ["5.1", "5.2"],
    scope: ["integration/"],
    outputs: ["integration/"],
    acceptance:
      "Frontend calls the real backend; the demo path works without manual data editing.",
  },
  {
    id: "5.4",
    stage: "S5",
    title: "Build the AI capability",
    owner: "ai-ml-engineer",
    deps: ["4.1"],
    scope: ["ai/"],
    outputs: ["ai/"],
    acceptance:
      "AI path has prompts, guardrails, timeout/fallback behavior and a deterministic demo mode.",
  },
  {
    id: "6.1",
    stage: "S6",
    title: "Integrate AI into the product flow",
    owner: "ai-ml-engineer",
    deps: ["5.1", "5.4"],
    scope: ["ai/"],
    outputs: ["ai/"],
    acceptance:
      "AI is reachable from the UI/API, failures degrade gracefully, and usage/cost is observable.",
  },
  {
    id: "6.2",
    stage: "S6",
    title: "Integrate third-party APIs and services",
    owner: "integration-engineer",
    deps: ["4.4", "5.1"],
    scope: ["integration/"],
    outputs: ["integration/"],
    acceptance:
      "Each external API uses environment configuration, handles errors/timeouts and has a safe fallback.",
  },
  {
    id: "7.1",
    stage: "S7",
    title: "Write the test strategy",
    owner: "qa-engineer",
    deps: ["3.2", "4.4"],
    scope: ["docs/testing/plan/"],
    outputs: ["docs/testing/plan/TEST_PLAN.md"],
    acceptance:
      "Unit, integration, API and end-to-end coverage map to acceptance criteria and demo-critical paths.",
  },
  {
    id: "7.2",
    stage: "S7",
    title: "Implement automated tests",
    owner: "qa-engineer",
    deps: ["5.1", "5.2", "7.1"],
    scope: ["tests/", "test/"],
    outputs: ["tests/", "test/"],
    acceptance:
      "Tests run with one documented command and fail for real regressions; no skipped demo-critical tests.",
  },
  {
    id: "7.3",
    stage: "S7",
    title: "Execute tests and publish the real report",
    owner: "qa-engineer",
    deps: ["7.2", "6.1", "6.2"],
    scope: ["docs/testing/reports/", "TEST_REPORT.md"],
    outputs: ["TEST_REPORT.md"],
    acceptance:
      "Command, environment, pass/fail counts, verbatim failures and unresolved bugs are recorded from an actual run.",
  },
  {
    id: "8.1",
    stage: "S8",
    title: "Reproduce, root-cause and fix blocking defects",
    owner: "debugging-engineer",
    deps: ["7.3"],
    scope: ["backend/", "frontend/", "ai/", "integration/", "docs/testing/bugs/"],
    outputs: ["docs/testing/bugs/"],
    acceptance:
      "Each bug has reproduction steps, root cause, minimal fix and the test that proves it is fixed.",
  },
  {
    id: "8.2",
    stage: "S8",
    title: "Run regression tests after repairs",
    owner: "qa-engineer",
    deps: ["8.1"],
    scope: ["tests/", "test/", "docs/testing/reports/"],
    outputs: ["docs/testing/reports/REGRESSION.md"],
    acceptance:
      "Full suite is re-run; fixed failures stay fixed and no new P0/P1 regression is introduced.",
  },
  {
    id: "9.1",
    stage: "S9",
    title: "Perform the security audit",
    owner: "security-engineer",
    deps: ["8.2"],
    scope: ["docs/security/", "SECURITY_REPORT.md"],
    outputs: ["docs/security/SECURITY_REPORT.md"],
    acceptance:
      "Secret scan, input/authz review, dependency review, headers/CORS review and severity-ranked findings.",
  },
  {
    id: "9.2",
    stage: "S9",
    title: "Review code quality and maintainability",
    owner: "code-reviewer",
    deps: ["8.2"],
    scope: ["docs/reviews/", "CODE_REVIEW.md"],
    outputs: ["docs/reviews/CODE_REVIEW.md"],
    acceptance:
      "Findings cite file:line, severity, rationale and a concrete fix; dead code and hidden coupling are called out.",
  },
  {
    id: "9.3",
    stage: "S9",
    title: "Resolve review and security findings",
    owner: "debugging-engineer",
    deps: ["9.1", "9.2"],
    scope: ["backend/", "frontend/", "ai/", "integration/"],
    outputs: ["docs/reviews/RESOLUTION.md"],
    acceptance:
      "Every blocking finding is fixed or explicitly accepted with owner, risk and follow-up date.",
  },
  {
    id: "10.1",
    stage: "S10",
    title: "Create CI/CD and deployment configuration",
    owner: "devops-engineer",
    deps: ["9.3"],
    scope: [".github/", "docs/deployment/ci.md"],
    outputs: [".github/", "docs/deployment/ci.md"],
    acceptance:
      "CI installs, builds, tests and runs the secret scan; deployment steps are documented and reproducible.",
  },
  {
    id: "10.2",
    stage: "S10",
    title: "Containerize the application",
    owner: "devops-engineer",
    deps: ["9.3"],
    scope: ["Dockerfile", "docker-compose.yml", ".dockerignore"],
    outputs: ["Dockerfile", "docker-compose.yml", ".dockerignore"],
    acceptance:
      "Image builds reproducibly, runs as non-root where practical, and serves a health endpoint.",
  },
  {
    id: "10.3",
    stage: "S10",
    title: "Deploy to the selected host",
    owner: "deployment-engineer",
    deps: ["10.1", "10.2"],
    scope: ["DEPLOYMENT.md", "deployment/", "docs/deployment/PRODUCTION.md"],
    outputs: ["DEPLOYMENT.md", "docs/deployment/PRODUCTION.md"],
    acceptance:
      "Deployment uses environment variables, has a rollback path, and required secrets are not committed.",
  },
  {
    id: "10.4",
    stage: "S10",
    title: "Verify the deployed product",
    owner: "deployment-engineer",
    deps: ["10.3"],
    scope: ["docs/deployment/VERIFICATION.md"],
    outputs: ["docs/deployment/VERIFICATION.md"],
    acceptance:
      "Public URL, HTTP status, health check, demo smoke test and observed limitations are recorded with timestamps.",
  },
  {
    id: "11.1",
    stage: "S11",
    title: "Build the pitch deck",
    owner: "pitch-agent",
    deps: ["10.4"],
    scope: ["docs/pitch/"],
    outputs: ["docs/pitch/PITCH.md"],
    acceptance:
      "Problem, insight, demo, architecture, impact, differentiation and ask fit a three-minute narrative.",
  },
  {
    id: "11.2",
    stage: "S11",
    title: "Write the demo script and backup plan",
    owner: "pitch-agent",
    deps: ["10.4"],
    scope: ["docs/pitch/demo/"],
    outputs: ["docs/pitch/demo/DEMO_SCRIPT.md"],
    acceptance:
      "Timed script, exact clicks, expected output, failure recovery and offline backup are documented.",
  },
  {
    id: "11.3",
    stage: "S11",
    title: "Finalize the public README",
    owner: "pitch-agent",
    deps: ["10.4"],
    scope: ["README.md"],
    outputs: ["README.md"],
    acceptance:
      "README explains the problem, demo, architecture, setup, tests and limitations in under five minutes of reading.",
  },
];

export const TASK_IDS = TASKS.map((task) => task.id);
export const TASKS_BY_ID = Object.fromEntries(TASKS.map((task) => [task.id, task]));

export const AGENT_ROLES = [
  { id: "hackforge", group: "Orchestration", mode: "primary", write: true },
  { id: "problem-analyst", group: "Strategy", mode: "subagent", write: false },
  { id: "researcher", group: "Strategy", mode: "subagent", write: false },
  { id: "innovation-agent", group: "Strategy", mode: "subagent", write: false },
  { id: "judge-simulator", group: "Strategy", mode: "subagent", write: false },
  { id: "product-manager", group: "Product & Design", mode: "subagent", write: true },
  { id: "system-architect", group: "Product & Design", mode: "subagent", write: true },
  { id: "ui-ux-designer", group: "Product & Design", mode: "subagent", write: true },
  { id: "frontend-architect", group: "Product & Design", mode: "subagent", write: true },
  { id: "backend-architect", group: "Product & Design", mode: "subagent", write: true },
  { id: "database-engineer", group: "Product & Design", mode: "subagent", write: true },
  { id: "frontend-developer", group: "Engineering", mode: "subagent", write: true },
  { id: "backend-developer", group: "Engineering", mode: "subagent", write: true },
  { id: "ai-ml-engineer", group: "Engineering", mode: "subagent", write: true },
  { id: "integration-engineer", group: "Engineering", mode: "subagent", write: true },
  { id: "qa-engineer", group: "Quality", mode: "subagent", write: true },
  { id: "debugging-engineer", group: "Quality", mode: "subagent", write: true },
  { id: "security-engineer", group: "Quality", mode: "subagent", write: false },
  { id: "code-reviewer", group: "Quality", mode: "subagent", write: false },
  { id: "devops-engineer", group: "Delivery", mode: "subagent", write: true },
  { id: "deployment-engineer", group: "Delivery", mode: "subagent", write: true },
  { id: "pitch-agent", group: "Delivery", mode: "subagent", write: true },
];

export const AGENT_IDS = AGENT_ROLES.map((role) => role.id);

export function validatePlan(tasks = TASKS) {
  const errors = [];
  const ids = new Set();
  const byId = new Map();

  for (const task of tasks) {
    if (ids.has(task.id)) errors.push(`Duplicate task id: ${task.id}`);
    ids.add(task.id);
    byId.set(task.id, task);
  }

  for (const task of tasks) {
    if (!AGENT_IDS.includes(task.owner)) {
      errors.push(`Task ${task.id} has unknown owner: ${task.owner}`);
    }
    if (!task.scope?.length) errors.push(`Task ${task.id} has no write scope`);
    for (const dep of task.deps) {
      if (!ids.has(dep)) errors.push(`Task ${task.id} depends on missing task ${dep}`);
    }
  }

  // Kahn's algorithm for cycle detection.
  const indegree = new Map(tasks.map((task) => [task.id, 0]));
  const adjacency = new Map(tasks.map((task) => [task.id, []]));
  for (const task of tasks) {
    for (const dep of task.deps) {
      if (!byId.has(dep)) continue;
      indegree.set(task.id, indegree.get(task.id) + 1);
      adjacency.get(dep).push(task.id);
    }
  }
  const queue = [...indegree.entries()].filter(([, degree]) => degree === 0).map(([id]) => id);
  let visited = 0;
  while (queue.length) {
    const id = queue.shift();
    visited += 1;
    for (const next of adjacency.get(id)) {
      indegree.set(next, indegree.get(next) - 1);
      if (indegree.get(next) === 0) queue.push(next);
    }
  }
  if (visited !== tasks.length) errors.push("Dependency graph contains a cycle");

  return errors;
}

/** Topological batches: tasks in the same batch have no dependency between them. */
export function dependencyBatches(tasks = TASKS) {
  const remaining = new Map(tasks.map((task) => [task.id, new Set(task.deps)]));
  const batches = [];
  const done = new Set();

  while (remaining.size) {
    const batch = [];
    for (const [id, deps] of remaining) {
      if ([...deps].every((dep) => done.has(dep))) batch.push(id);
    }
    if (!batch.length) throw new Error("Cannot schedule tasks: dependency cycle detected");
    batches.push(batch);
    for (const id of batch) {
      done.add(id);
      remaining.delete(id);
    }
  }
  return batches;
}
