---
name: Pitch Preparation
description: Build a three-minute narrative, a click-exact demo script, a backup plan and judge Q&A from verified product facts.
---

# Pitch Preparation

Use this in the last 10–15% of the build, after the demo path is stable.

## Inputs

- Verified demo URL or tested local fallback.
- Real capabilities, measurements and limitations.
- Problem brief, differentiation and impact numbers.

## Workflow

1. **Write the one-liner.** "For [user] who [pain], [product] [outcome] using [insight]." Make it sayable in one breath.
2. **Build the narrative arc:**
   - Hook (0:00–0:15): a concrete user moment, not company boilerplate.
   - Problem (0:15–0:35): who hurts, how often, what it costs.
   - Insight (0:35–0:50): the non-obvious observation.
   - Demo (0:50–2:10): the product doing the thing, live.
   - How it works (2:10–2:30): architecture in one visual.
   - Impact and ask (2:30–3:00): measurable outcome, next step.
3. **Design the demo for failure.** Seed data, pre-warmed app, backup video, local fallback, screenshots. Rehearse the exact clicks.
4. **Make the wow moment undeniable.** Show before/after on one screen; avoid explaining while the audience waits.
5. **Prepare Q&A.** Include: why now, why you, what is fake, how it scales, privacy, cost, what breaks first.
6. **Write the README** with the same truth: problem, demo, setup, architecture, tests, limitations.
7. **Rehearse out loud** with a timer. Cut words, not the demo.
8. **Freeze** the demo environment. No code changes without re-verification.

## Three-minute script template

```markdown
# Demo Script
## Preconditions
- URL:
- Login/seed:
- Browser zoom:
## Steps
1. (0:00) Open ... Expected: ...
2. (0:20) Click ... Expected: ...
3. (0:50) Show ... Expected: ...
4. (2:10) Architecture slide ...
5. (2:40) Impact + ask ...
## Failure recovery
- If app is slow: ...
- If API fails: ...
- If login fails: ...
## Backup
- Video path:
- Local command:
```

## Verification

- [ ] Read aloud under the time limit.
- [ ] Every claim maps to a working feature or a labelled estimate.
- [ ] Demo rehearsed on the real URL, from a cold start.
- [ ] Backup exists and was played once.
- [ ] Q&A has honest answers, including "not built yet".
- [ ] README setup works from a clean checkout.
- [ ] No fabricated metric, logo, user quote or screenshot.

## Anti-patterns

- A slide deck with no live product.
- Demo steps that depend on typing a long prompt live.
- Explaining architecture before showing value.
- Hiding a broken feature instead of cutting it.
- Claiming production readiness from a hackathon prototype.
