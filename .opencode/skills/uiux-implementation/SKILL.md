---
name: UI/UX Implementation
description: Turn flows into accessible, responsive, fast UI with complete loading, empty, error and success states.
---

# UI/UX Implementation

Use this when moving from wireframes to a working demo interface.

## Inputs

- User journeys, wireframes and component inventory.
- Design tokens (colours, type, spacing) if they exist.
- API contracts and realistic demo data.

## Workflow

1. **Set the frame.** Define the page shell, max width, spacing scale, type scale and one accent colour. Use system fonts unless a brand font is available.
2. **Build the happy path first.** One screen, one primary action, one visible result. Use real-shaped data.
3. **Implement every state:**
   - loading: skeleton or labelled spinner, no layout jump
   - empty: explain what to do next, with a clear action
   - error: what happened, retry, and a support path
   - success: confirmation that matches the user's mental model
4. **Responsive check.** 390px phone, 768px tablet, 1280×720 projector. No horizontal scroll. Primary action reachable without zoom.
5. **Accessibility pass.** Semantic elements, labels, focus-visible, keyboard order, contrast ≥ 4.5:1 for text, no colour-only status.
6. **Performance pass.** Avoid huge images, unnecessary fonts and client-side waterfalls. Lazy-load below the fold.
7. **Copy pass.** Buttons say what happens ("Generate summary", not "Submit"). Errors say what to do next.
8. **Polish only the demo path.** Remove animations that hide latency or risk jank.

## Component contract

For each component document:

```text
Name:
Purpose:
Props / data:
States: default | loading | empty | error | disabled
Keyboard:
Responsive behaviour:
```

## Verification

- [ ] Demo path works at 1280×720 and 390px.
- [ ] Empty, loading, error and success states were exercised.
- [ ] Keyboard-only navigation reaches every control.
- [ ] Focus is visible and not trapped.
- [ ] Contrast meets 4.5:1 for body text.
- [ ] No console errors on the demo path.
- [ ] No placeholder image or lorem ipsum remains.
- [ ] Lighthouse performance/accessibility issues on the demo page are understood.

## Anti-patterns

- Building a design system before the first screen works.
- Hiding errors in a toast that disappears.
- Using colour alone for success/failure.
- Animating the demo path so much that it feels slow.
- Copying a template's visual clutter.
