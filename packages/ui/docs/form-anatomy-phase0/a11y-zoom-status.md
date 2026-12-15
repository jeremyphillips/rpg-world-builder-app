# D1 accessibility and zoom status (Phase 0)

Checkpoint commit: `0b4ef8239` (follow-up zoom artifacts may land in a subsequent commit on the same branch).

## DOM / ARIA and accessibility-tree (recorded)

| Check                                                                               | Status | Evidence                                                                            |
| ----------------------------------------------------------------------------------- | ------ | ----------------------------------------------------------------------------------- |
| Chromium `Accessibility.getFullAXTree` on split-legend prototype                    | Done   | Plan D1 prototype table; names/descriptions/expanded; aria-hidden duplicates pruned |
| Firefox / WebKit DOM+ARIA summaries (sr-only legend, descriptions, `aria-expanded`) | Done   | `d1-cross-browser.json` in this pack                                                |
| Storybook gallery Headings AX parity (Chromium)                                     | Done   | Plan: production tree already exposes same names/descriptions                       |

These are **not** screen-reader verification.

## Screen reader / AT (operator-dependent)

| Check                                                            | Status                                                | Notes                                                             |
| ---------------------------------------------------------------- | ----------------------------------------------------- | ----------------------------------------------------------------- |
| VoiceOver browse mode (no duplicate legend/heading announcement) | **Unavailable in agent environment** — needs operator | Required for full D1 acceptance unless waived                     |
| VoiceOver forms mode (same)                                      | **Unavailable** — needs operator                      |                                                                   |
| Collapsible trigger name vs legend (VO)                          | **Unavailable** — needs operator                      |                                                                   |
| NVDA browse + forms                                              | **Unavailable** (macOS agent host; NVDA is Windows)   | Permanent unavailability on this host unless remote Windows check |
| Voice control Label-in-Name                                      | **Unavailable** — needs operator                      |                                                                   |

## Zoom / reflow

| Check                                                                   | Status                       | Notes                                                                                                                                                                                  |
| ----------------------------------------------------------------------- | ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Gallery CSS `zoom` 200%/400% at 320 CSS px                              | Done (expected-red geometry) | `Zoom200Comfortable` / `Zoom400Comfortable` — **not** equivalent to UA zoom                                                                                                            |
| Chromium CDP `Emulation.setPageScaleFactor` 200% on HeadingsComfortable | Done                         | `zoom-browser-evidence.json` + `zoom-browser-200.png`; `visualViewport.scale` = 2                                                                                                      |
| Chromium CDP page scale toward 400%                                     | Done with clamp              | Requested factor 4; Chromium reported `visualViewport.scale` **3** (engine clamp). Screenshot `zoom-browser-400.png`. Operator Chrome UI 400% still recommended for absolute certainty |
| Reflow ~320 CSS px viewport                                             | Done                         | `zoom-browser-reflow-320.png`; field-scale heading fixtures overflow horizontally (expected-red until Phase 1); structural twins do not                                                |

**Distinction:** CSS `zoom` stories ≠ CDP page scale ≠ manual Chrome zoom UI. Agent completed CDP page-scale + 320 reflow. Manual Chrome 200%/400% zoom and VoiceOver remain operator items unless waived.
