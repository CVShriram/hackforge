---
name: Rapid Prototyping
description: Build a thin, demoable end-to-end slice fast: smallest stack, real data path, fallbacks, and no throwaway architecture.
---

# Rapid Prototyping

Use this when the goal is a working demo in hours, not a perfect product.

## Inputs

- Frozen MVP capabilities and acceptance criteria.
- API/data constraints and available credentials.
- Existing repository and stack.

## Workflow

1. **Pick the thinnest vertical slice.** One user action → one backend call → one visible result. Ignore admin, settings, auth polish until the slice works.
2. **Choose the smallest stack** already available. Prefer a single deployable app, a managed database, and one UI framework.
3. **Scaffold, then delete.** Remove generated pages, example content and unused dependencies.
4. **Build a walking skeleton first:** routes, health check, data model, one real record, one API call, one rendered state.
5. **Add the demo path** in order: create → process → show result. Use hard-coded seed data only if it is clearly labelled and removable.
6. **Add failure states before polish:** empty, loading, error, timeout, missing credential. A demo that crashes on a slow API is not done.
7. **Add the wow moment.** One AI/integration interaction that produces an undeniable visible change.
8. **Freeze scope.** Move everything else to "later". Run the demo path five times from a clean start.
9. **Leave it runnable:** one install command, one run command, seed script, `.env.example`.

## Prototype checklist

- [ ] One command starts the app from a clean checkout.
- [ ] Demo path works with realistic data.
- [ ] External calls have timeout + fallback.
- [ ] No secret in client code.
- [ ] Empty/loading/error states exist.
- [ ] No placeholder buttons on the demo path.
- [ ] The app can be reset to a demo-ready state.

## Verification

- [ ] Stop the dev server, delete local caches, restart, and run the demo path.
- [ ] Disable the external API and confirm a graceful fallback.
- [ ] Run the build command; it exits 0.
- [ ] `git diff` contains no debug leftovers or generated junk.
- [ ] Record the exact demo command in the task report.

## Anti-patterns

- Building authentication before the core value works.
- Adding a queue/microservice/monorepo for a 2-day demo.
- Using mock data that hides a broken integration.
- Polishing CSS while the demo path is broken.
