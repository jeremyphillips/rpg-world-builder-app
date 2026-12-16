# ClassReference axe smoke failures (pre-existing)

**Disposition:** Pre-existing token / ClassReference presentation defects, **out of scope** for form anatomy recovery Phase 0. Track under contrast / ClassReference hygiene separately. These are **not** geometry regressions from gallery work.

**Exposure:** Before the test-runner tag fix (`getStoryContext(page, context).tags`), the `control-parity` `postVisit` branch never ran, so ClassReference axe smoke was not exercised on the parity tag dispatch path. The 14 failures below were **newly enforced** by that fix, not introduced by gallery fixtures.

**Source log:** `packages/ui/.tmp/phase0-session3/control-parity-run.log` (session 3 baseline run).

**Parity recording (post fix):** `test-runner.ts` now snapshots `control-parity` **before** the `context.hasFailure` early return. Re-run 2026-12-15: **35 / 35** JSON files under `packages/ui/.tmp/control-parity/current/` despite **14** still failing axe smoke (`packages/ui/.tmp/phase0-session3/control-parity-rerun.log`).

| Story id                                         | Rule(s)                 | Element / summary                                                                               |
| ------------------------------------------------ | ----------------------- | ----------------------------------------------------------------------------------------------- |
| `primitives-floatinglabelfield--class-reference` | `color-contrast`        | `.ui-floating-label-field__text` “School” — ratio **4.2** (#83796a on #fffdf8); needs 4.5:1     |
| `primitives-card--class-reference`               | `color-contrast`        | Disabled transparent / quiet card content — ratio **3.03** (#9a9182 on #fffcf1)                 |
| `forms-controls-checkbox--class-reference`       | `color-contrast`        | ClassReference utility caption (`text-warning` peer note) — ratio **3.68** (#c56c21 on #fffcf1) |
| `components-badge--class-reference`              | `color-contrast`        | `ui-badge--strong-info` — ratio **3.06** (#fffcf1 on #5897c7)                                   |
| `primitives-button--class-reference`             | `color-contrast`        | Warning-tone ClassReference caption — ratio **3.68**                                            |
| `forms-searchbar--class-reference`               | `color-contrast`        | Warning-tone ClassReference caption — ratio **3.68**                                            |
| `ui-joinedpair--class-reference`                 | `color-contrast`        | Warning-tone ClassReference caption — ratio **3.68**                                            |
| `primitives-insetpanel--class-reference`         | `color-contrast`        | Warning-tone ClassReference caption — ratio **3.68**                                            |
| `primitives-inputactiongroup--class-reference`   | `color-contrast`        | Warning-tone ClassReference caption — ratio **3.68**                                            |
| `ui-identityrow--class-reference`                | `color-contrast`        | Warning-tone ClassReference caption — ratio **3.68**                                            |
| `primitives-toast--class-reference`              | `color-contrast`        | Warning-tone ClassReference caption — ratio **3.68**                                            |
| `ui-tabs--class-reference`                       | `aria-valid-attr-value` | Radix tab trigger `aria-controls` id (test-runner timing); not a contrast defect                |
| `primitives-input--class-reference`              | `color-contrast`        | Warning-tone ClassReference caption — ratio **3.68**                                            |
| `forms-controls-switch--class-reference`         | `color-contrast`        | Multiple swatches in grid (warning **3.68**, muted label **4.2**, disabled **3.03**, etc.)      |

Tagged parity ids (35) and geometry story count: see `tag-coverage.json` in this directory.
