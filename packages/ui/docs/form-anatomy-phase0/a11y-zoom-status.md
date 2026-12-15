# D1 accessibility and zoom status (Phase 0)

## DOM / ARIA and accessibility-tree (recorded)

| Check                                                                               | Status           | Evidence                                                                            |
| ----------------------------------------------------------------------------------- | ---------------- | ----------------------------------------------------------------------------------- |
| Chromium `Accessibility.getFullAXTree` on split-legend prototype                    | Done (session 3) | Plan D1 prototype table; names/descriptions/expanded; aria-hidden duplicates pruned |
| Firefox / WebKit DOM+ARIA summaries (sr-only legend, descriptions, `aria-expanded`) | Done             | `d1-cross-browser.json` in this pack                                                |
| Storybook gallery Headings AX parity (Chromium)                                     | Done             | Plan: production tree already exposes same names/descriptions                       |

These are **not** screen-reader verification.

## Screen reader / AT (operator-dependent)

| Check                                                            | Status                                                | Notes                                                   |
| ---------------------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------- |
| VoiceOver browse mode (no duplicate legend/heading announcement) | **Unavailable in agent environment** — needs operator | Required for full D1 acceptance unless waived           |
| VoiceOver forms mode (same)                                      | **Unavailable** — needs operator                      |                                                         |
| Collapsible trigger name vs legend (VO)                          | **Unavailable** — needs operator                      |                                                         |
| NVDA browse + forms                                              | **Unavailable** (macOS agent host; NVDA is Windows)   | Record permanent unavailability or remote Windows check |
| Voice control Label-in-Name                                      | **Unavailable** — needs operator                      |                                                         |

## Zoom / reflow

| Check                                                   | Status                                | Notes                                                                                                                   |
| ------------------------------------------------------- | ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Gallery CSS `zoom` 200%/400% at 320 CSS px              | Done (expected-red geometry)          | `Zoom200Comfortable` / `Zoom400Comfortable` JSON under `.tmp/form-composition-geometry` — **not** equivalent to UA zoom |
| True browser page zoom 200%/400% on one heading fixture | Pending this closure run              | Must use browser zoom / visualViewport, not CSS zoom                                                                    |
| Reflow ~320 CSS px                                      | Covered by gallery width 320 fixtures | Expected-red until Phase 1                                                                                              |
