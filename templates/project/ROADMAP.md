# Roadmap — {{PROJECT_NAME}}

> Owner: `product-manager` · Execution order is enforced by `.hackforge/state.json`.

## Timebox

| Window | Goal | Demoable artifact |
| --- | --- | --- |
| 0–15% | Problem, research, idea selection | Decision record + success metrics |
| 15–30% | MVP definition and design | Brief, architecture, API, schema, UI flows |
| 30–65% | Implementation and integrations | Working end-to-end demo path |
| 65–80% | Testing and repair | Green acceptance tests + TEST_REPORT |
| 80–90% | Security, review, deployment | Verified public URL |
| 90–100% | Pitch and rehearsal | Deck, demo script, backup recording |

## Critical path

`problem analysis → idea decision → MVP → architecture → backend+frontend → integration → tests → fixes → deploy → pitch`

## Parallel lanes

- **Lane A (backend):** backend architect → backend developer → integration engineer
- **Lane B (frontend):** UI/UX → frontend architect → frontend developer
- **Lane C (AI):** AI engineer starts after architecture; joins after backend core
- **Lane D (quality):** QA writes the test plan while builders implement

## Cut lines

If time runs short, cut in this order:

1. Stretch features not on the demo path.
2. Non-critical third-party integrations.
3. Admin/settings surfaces.
4. Cosmetic polish.

**Never cut:** the demo path, automated smoke test, security fixes, deployment verification.

## Definition of done for the MVP

- [ ] Every demo-critical acceptance criterion passes in a real browser.
- [ ] Backend + frontend run from documented commands.
- [ ] AI/integration path has a deterministic fallback.
- [ ] `TEST_REPORT.md` contains a real run with pass/fail counts.
- [ ] No unresolved P0/P1 defect.
- [ ] Public URL verified or a local demo command is proven.
