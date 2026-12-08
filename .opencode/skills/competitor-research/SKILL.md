---
name: Competitor Research
description: Build a cited landscape of comparable products, prior art, APIs, datasets and open-source building blocks without fabricating evidence.
---

# Competitor Research

Use this to find the real gap and the fastest reusable building blocks.

## Inputs

- Problem brief with users, constraints and judging criteria.
- Web access and, when available, app stores, GitHub, Product Hunt, academic search.
- A time budget: usually 20–40 minutes for a hackathon.

## Workflow

1. **Define search axes.** Problem keywords, user segment, technology, competitor category, "alternative to X".
2. **Find 5–10 comparables.** For each: name, URL, what it does, target user, pricing/free tier, obvious gap.
3. **Find prior art.** Hackathon winners, research papers, open-source repos, patents if relevant. Note what they got right and what they missed.
4. **Find building blocks.** APIs, SDKs, datasets, embeddings, auth, payments, maps, AI models. For each record: docs URL, auth type, free-tier limit, latency, license, data restrictions.
5. **Verify feasibility.** Actually open the docs/pricing page. Record the limit that could break the demo. If you cannot verify, mark `UNVERIFIED`.
6. **Compare build vs reuse.** For each core capability: reuse, wrap, or build. State why.
7. **Extract the gap.** Write one paragraph: "Existing tools do X for Y, but fail at Z for W because…". This becomes the innovation input.
8. **Write the dossier** with a numbered source list and access dates.

## Output template

```markdown
# Research Dossier
## Method and date
## Comparable solutions (table)
## Prior art / winners
## Building blocks (API, limits, cost, license, docs)
## Build vs reuse
## The gap
## Evidence gaps
## Sources (numbered, URL, access date)
```

## Quality bar

- Every non-obvious claim has a source.
- Free-tier limits are specific (requests/day, tokens, rows, seats).
- The gap is falsifiable, not marketing language.
- At least one "boring" reuse option is included.

## Verification

- [ ] 5+ comparables with URLs.
- [ ] 3+ reusable building blocks with limits.
- [ ] Each URL opens or is marked inaccessible.
- [ ] No invented features, prices or limits.
- [ ] The gap paragraph is specific enough to design against.

## Anti-patterns

- Copying competitor marketing as fact.
- Recommending an API without checking auth/quota.
- Researching forever instead of timeboxing.
- Ignoring licensing for datasets or code.
