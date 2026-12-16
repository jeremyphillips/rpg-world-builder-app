# Phase 0 gallery failure classification

**Scope:** Report-mode geometry from `packages/ui/.tmp/form-composition-geometry/current/` (default `FORM_COMPOSITION_GEOMETRY_ENFORCE` unset). Failures document **known Phase 0 defects** against the approved expected table — not test harness breakage unless noted.

## Gallery reconcile (session 3 + post-fix)

| Metric                                    | Count                                                                         |
| ----------------------------------------- | ----------------------------------------------------------------------------- |
| Geometry-tagged stories                   | **15** (14 group stories + `DisclosureTransitionPlay`)                        |
| Fixture instances in last full JSON sweep | **14** story files; **270** fixtures / **1000** checks in session 3 reconcile |
| Check failures (expected-red)             | **418**                                                                       |
| Execution failures                        | See below                                                                     |

Post-fix **DisclosureTransitionPlay:** play completes; JSON at  
`packages/ui/.tmp/form-composition-geometry/current/internal-forms-composition-gallery--disclosure-transition-play.json`  
(**1** fixture, **2** checks, **0** failures on final closed-state measure after Add→Remove sequence).

## Expected-red geometry (contract defects)

Failures align with Phase 0 findings in the form anatomy recovery plan:

| Check id (top counts)                                | Typical defect                                                                                |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `heading-to-body` (48)                               | Structural / field-scale heading→body uses wrong gap vs 16/12 or 6/4 region gap               |
| `twin-body`, `twin-hint` (28 each)                   | Fieldset action grid leaks heading column; twin offset / width vs nested fieldset content box |
| `name-to-hint` (28)                                  | Field-scale name→hint measures region gap 6/4 instead of **2**                                |
| `control-to-meta`, `reservation-one-line` (20)       | Stability reservation / derived meta spacing                                                  |
| `body-spans-group` (20)                              | Body does not span nested fieldset content width                                              |
| `name-to-description` (15)                           | Structural name→description **0** vs 8/4                                                      |
| `hit-die-band`, `sizes-band`, `primary-band` (14–16) | Label band / per-field container chrome (`--copy` band, 0 region gaps)                        |
| `no-empty-control-band` (10)                         | Copy-only checkbox control slot still reserves band (e.g. 0 XP)                               |
| `no-horizontal-overflow` (10)                        | 320px overflow on hard combinations                                                           |

JSON under `.tmp/form-composition-geometry/current/` is the machine-readable inventory; story ids follow Storybook slug form (`internal-forms-composition-gallery--*`).

## Execution failures

| Issue                                                                                                                                                                                                  | Status                                                                                                                                                                             |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **DisclosureTransitionPlay** — `getByRole('button', /remove alternative movement/)` matched multiple nodes when the story mounted both `transition-disclosure-closed` and `transition-disclosure-open` | **Fixed** — play story mounts closed fixture only; interactions scoped to the gallery fixture root (`FORM_COMPOSITION_FIXTURE_ATTR`); remove click uses first match within fixture |
| Missing `internal-forms-composition-gallery--disclosure-transition-play.json` when play failed before `postVisit`                                                                                      | **Resolved** after play fix                                                                                                                                                        |
| Vacuous pass / missing probe                                                                                                                                                                           | **None** observed in post-fix gallery run (`Test Suites: 1 passed`, 15/15 tests)                                                                                                   |
| Infra (Storybook down, tag dispatch)                                                                                                                                                                   | Not applicable — Storybook at `http://localhost:6006` for re-verify                                                                                                                |

## Not classified as geometry regressions

- ClassReference axe smoke failures on `control-parity` stories — see `axe-contrast-disposition.md` (parity JSON still recorded for all 35 ids after test-runner change).
