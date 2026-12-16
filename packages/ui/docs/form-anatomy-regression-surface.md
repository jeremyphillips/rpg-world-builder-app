# Form anatomy regression surface

**Phase 6 production accounting:** [form-anatomy-phase6-production-accounting.md](form-anatomy-phase6-production-accounting.md) and [`form-anatomy-phase0/baselines/production/phase6/`](form-anatomy-phase0/baselines/production/phase6/README.md). (Phase 5)

Maintained inventory of foundation guards from Phases 1–4 plus Phase 5 cross-phase and vacuous-pass enforcement. The authoritative machine-readable list lives in [`form-anatomy-regression-inventory.ts`](../src/storybook/form-anatomy-regression-inventory.ts).

## Storybook geometry (PR job)

- Gallery: `Internal/Forms/Composition/Gallery` — tagged `form-composition-geometry`.
- Probe + vacuous-pass guard: [`form-composition-geometry.ts`](../src/storybook/form-composition-geometry.ts).
- Test-runner hook: [`test-runner.ts`](../.storybook/test-runner.ts) writes `.tmp/form-composition-geometry/current/<storyId>.json`.
- **CI:** [`.github/workflows/storybook-a11y.yml`](../../../.github/workflows/storybook-a11y.yml) sets `FORM_COMPOSITION_GEOMETRY_ENFORCE=1` for `@rpg/ui` only.
- **CSS-zoom deferral (P1):** `Zoom200Comfortable` and `Zoom400Comfortable` add `form-composition-geometry-deferred` so enforce still records JSON but does not fail the job on zoom geometry regressions.

Local enforce (non-zoom):

```bash
pnpm --filter @rpg/ui build-storybook --quiet
FORM_COMPOSITION_GEOMETRY_ENFORCE=1 pnpm --filter @rpg/ui test-storybook:ci
```

## Negative fixtures (gallery + Vitest)

| Guard                        | Enforcement                                                           | Negative                                                   |
| ---------------------------- | --------------------------------------------------------------------- | ---------------------------------------------------------- |
| Heading import boundary      | `form-heading-row.import-boundary.test.ts`                            | `form-composition-heading-leak-negative.tsx`               |
| Heading row anatomy          | `form-heading-row.guards.test.tsx`                                    | `form-composition-heading-leak-negative.tsx`               |
| Region participation         | `field-region-participation.lib.test.ts`                              | `form-composition-participation-fake-control-negative.tsx` |
| Canonical composition        | `assert-canonical-field-composition.test.ts`                          | `rejected-architecture.fixtures.ts`                        |
| Spacing edges                | `form-composition-spacing.guards.test.ts`                             | `#negative-copy-band` inline harness                       |
| Message region / derivedMeta | `form-heading-row.guards.test.tsx`                                    | `form-composition-peer-display-negative.tsx`               |
| Cross-phase                  | `form-anatomy-regression-inventory.test.ts`                           | `form-composition-cross-phase-negative.tsx`                |
| Vacuous pass                 | `test-runner.ts` + `form-composition-geometry.vacuous.guards.test.ts` | empty canvas harness                                       |

Deliberate-failure Storybook stories use `storybook-test-runner-skip`; Vitest and inventory tests own enforcement.

## Dashboard navigation (Phase 4 — not moved)

- [`content-schema-form-shell-navigation.test.tsx`](../../../apps/dashboard/src/features/content/lib/forms/shells/layout/content-schema-form-shell-navigation.test.tsx)
- [`form-unsaved-changes-guard.test.tsx`](../../../apps/dashboard/src/lib/form-unsaved-changes-guard.test.tsx)

Phase 0 evidence pack: [form-anatomy-phase0/](form-anatomy-phase0/README.md).
