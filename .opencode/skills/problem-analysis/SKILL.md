---
name: Hackathon Problem Analysis
description: Turn an ambiguous hackathon prompt into users, constraints, judging criteria, demo surface, risks and testable assumptions.
---

# Hackathon Problem Analysis

Use this before any solution work. A wrong problem statement wastes the entire build.

## Inputs

- Verbatim problem statement, rules, judging criteria and time limit.
- Any sponsor/API constraints, required stack, or forbidden tools.
- Existing project docs, if this is a continuation.

## Workflow

1. **Copy the prompt verbatim.** Do not paraphrase yet. Highlight nouns that imply users, data, actions and constraints.
2. **Separate the asks:**
   - Explicit ask: what the prompt literally requests.
   - Implicit ask: what a judge expects to see working.
   - Political ask: sponsor technology or theme that must be visible.
3. **Identify users and moments.** For each user, write: "When ___, they struggle to ___, which costs ___." Reject generic users ("students") without a moment.
4. **Extract constraints.** Time, team size, stack, hosting, data access, credentials, compliance, demo format.
5. **Map the rubric.** For each criterion, write the observable proof the judges will see. If a criterion cannot be shown in the demo, flag it.
6. **Define the demo surface.** Write the 90-second story: open → action → visible result → wow moment → impact. It must be executable with the data you can obtain.
7. **List assumptions.** Tag each `[FACT]`, `[ASSUMPTION]` or `[UNVERIFIED]`. For every assumption, name the cheapest validation.
8. **List risks and disqualifiers.** Privacy, safety, policy, API terms, missing data, hardware.
9. **Write the brief.** Keep it under 1200 words and end with the three decisions the team must make next.

## Output template

```markdown
# Problem Brief
## Verbatim problem
## Explicit / implicit / sponsor ask
## Users and moments of pain
## Judging criteria → observable proof
## Hard constraints / soft preferences
## Demo surface (90 seconds)
## Facts / assumptions / unverified
## Unknowns and cheap validation
## Risks and disqualifiers
## Decisions needed
```

## Quality bar

- A teammate can read the brief and start designing without asking "who is this for?"
- Every judging criterion has a demo check.
- Every unverified claim has a validation step.
- No invented statistics, quotes or user research.

## Verification

- [ ] The original prompt is quoted exactly.
- [ ] At least one explicit user moment is written as a before/after.
- [ ] Every rubric criterion maps to something observable.
- [ ] The demo fits the time limit and available data.
- [ ] Risks include at least one non-technical risk.
- [ ] No placeholder or lorem ipsum text remains.

## Anti-patterns

- Jumping to features before defining the user moment.
- Treating sponsor tech as the product.
- Designing a demo that needs manual data entry on stage.
- Hiding uncertainty instead of labelling it.
