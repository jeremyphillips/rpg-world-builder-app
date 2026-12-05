# Character builder (component subsystem)

Builder-only presentation and step composition for the character feature.
**Convention SSOT:**
[directory-organization.md § Complex component organization](../../../../../../docs/directory-organization.md#complex-component-organization).

## Three consumption tiers

| Tier                   | Modules                                                                                                                                                | Who may import                                                                 |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| **Subsystem-public**   | [`index.ts`](./index.ts) — `CharacterBuilderPageShell`, `CharacterBuilderShell` (+ props types) only                                                   | Feature hosts via **`@/features/character`**; not the builder barrel elsewhere |
| **Subsystem-internal** | `builder-form-continue-registration.tsx`; `shell/chrome/*` (incl. `validation-alert`); `shell/character-builder-shell.variants.ts`; preview rail entry | Builder **`steps/`** and **`shell/`** peers via **relative** imports only      |
| **Family-private**     | `shell/internal/**`, `shell/preview/internal/**`, `fields/internal/**`                                                                                 | Same family only — steps must not reach these paths                            |

## Families

| Family        | Role                                                                                        |
| ------------- | ------------------------------------------------------------------------------------------- |
| **`shell/`**  | Page + controller shells, chrome, preview rail; public entrypoints at family root           |
| **`fields/`** | Dependent choice section (species step); header in `fields/internal/`                       |
| **`steps/`**  | Canonical step composition roots — domain UI stays in sibling `equipment/`, `spells/`, etc. |

Shell owns chrome and preview anatomy. **Do not** import `shell/internal/**`, `shell/preview/internal/**`, or `fields/internal/**` from `steps/`.

## Import rules

| Consumer                                                      | Required path                                                                                                                                                       |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Cross-feature**                                             | `@/features/character` only                                                                                                                                         |
| **Feature-internal (routes, NPC, hooks, list, equipment, …)** | Builder hosts → `@/features/character`. Domain widgets → their domain paths under `components/`. **Never** `components/builder/**` deep paths or the builder barrel |
| **`features/character/index.ts`**                             | Sole production importer of `components/builder` (re-exports PageShell + Shell); `buildBarrelReexporterGuard` enforces barrel-only + deep bans on that file         |
| **Builder insiders**                                          | Relative imports only; **never** `@/features/character/components/builder` or `@/features/character`                                                                |

## Documented exceptions (non-growing)

| Exception        | Scope                                                                                                           |
| ---------------- | --------------------------------------------------------------------------------------------------------------- |
| **Card recipes** | `apps/dashboard/src/stories/card-recipes/**` may deep-import `steps/**` modules for Storybook catalog rows only |

No other production deep imports into `steps/`, `shell/`, or `fields/`.

## Deferred

Physical hybrid verification nesting under most of `steps/**` is **deferred**; ESLint boundaries are **not**.

## Enforcement (dashboard)

Declarative registration in [`eslint/subsystem-boundaries.js`](../../../../../eslint/subsystem-boundaries.js)
(`createSubsystemBoundaryGuards`) with builder overlays in
[`eslint.config.js`](../../../../../eslint.config.js).
Draft mutation recurrence guards for builder **steps**, step hooks, and shell step
wiring live in
[`eslint/character-builder-mutation-boundary.js`](../../../../../eslint/character-builder-mutation-boundary.js)
(typed `BuilderStepSessionMutations` only — no generic patch callbacks, store writers, or
contracts draft-mutation helpers on step surfaces).
Matrix coverage: `src/test/character-builder-enforcement-eslint-guard.test.ts` via
[`eslint-guard-harness.ts`](../../../test/eslint-guard-harness.ts).
