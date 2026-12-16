# D1 accessibility and zoom status (Phase 0)

Phase 0 accepted against tip `440768421`. Operator decisions 2026-12-15 recorded below.

## DOM / ARIA and accessibility-tree (recorded)

| Check                                                                               | Status | Evidence                                                                            |
| ----------------------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------------------- |
| Chromium `Accessibility.getFullAXTree` on split-legend prototype                    | Done   | Plan D1 prototype table; names/descriptions/expanded; aria-hidden duplicates pruned |
| Firefox / WebKit DOM+ARIA summaries (sr-only legend, descriptions, `aria-expanded`) | Done   | `d1-cross-browser.json` in this pack                                                |
| Storybook gallery Headings AX parity (Chromium)                                     | Done   | Plan: production tree already exposes same names/descriptions                       |

These are **not** screen-reader verification. Automated a11y + cross-browser checks are **retained**.

## Screen reader / AT

| Check                                                | Status                                        | Notes                                                                      |
| ---------------------------------------------------- | --------------------------------------------- | -------------------------------------------------------------------------- |
| VoiceOver browse + forms; collapsible trigger naming | **Waived for Phase 0 gate only** (2026-12-15) | Outstanding limitation of **final** accessibility acceptance — not cleared |
| NVDA browse + forms                                  | **Waived for Phase 0 gate only**              | Same; Windows AT not available on agent host                               |
| Voice control Label-in-Name                          | **Waived for Phase 0 gate only**              | Same                                                                       |

## Zoom / reflow

| Check                                                         | Status                                               | Notes                                                                               |
| ------------------------------------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------- |
| Gallery CSS `zoom` 200%/400% at 320 CSS px                    | Done (expected-red geometry)                         | Not equivalent to UA zoom                                                           |
| Chromium CDP `Emulation.setPageScaleFactor` 200% + 320 reflow | **Accepted for Phase 0**                             | `zoom-browser-evidence.json`, `zoom-browser-200.png`, `zoom-browser-reflow-320.png` |
| True browser **400%** zoom (Chrome UI)                        | Deferred to **foundation acceptance** (Phase 1 gate) | CDP toward 400% recorded with engine clamp (~3×); not Phase 0 proof                 |

**Distinction:** CSS `zoom` stories ≠ CDP page scale ≠ manual Chrome zoom UI.
