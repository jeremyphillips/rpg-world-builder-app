# Table-builder (component subsystem)

Authoring UI for progression and general tables — modal host, values grid,
columns editor, and live preview. **Convention SSOT:**
[directory-organization.md](../../../../../../docs/directory-organization.md#complex-component-organization).

Read-side rendering stays in sibling [`components/tables/`](../tables/). Shared
`TableGridPresentation` and contract projectors live in
[`lib/tables/`](../../lib/tables/).

## Three consumption tiers

| Tier                   | Modules                                                                                                                                 | Who may import                                                                      |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| **Subsystem-public**   | [`index.ts`](./index.ts) — `TableBuilderModal`, `TableBuilderValuesPane` (+ props types) only                                          | Supported UI hosts per table below                                                  |
| **Subsystem-internal** | Composition root (`table-builder.tsx`, shared `table-builder.variants.ts`, `table-builder-kind-field.tsx`, `table-builder-inset-gate.tsx`) | Peer families via **relative** imports only                                         |
| **Family-private**     | `modal/internal/**`, `columns/internal/**`, `values/internal/**`                                                                         | Same family only                                                                    |

## Families

| Family        | Role                                                                                  |
| ------------- | ------------------------------------------------------------------------------------- |
| **`modal/`**  | Modal entry, variants; `internal/` extended-progression dock (sole production mounter) |
| **`columns/`**| Column editor and empty/confirm flows                                                 |
| **`values/`** | Values grid; `TableBuilderValuesPane` embed at family root                            |
| **`preview/`**| Draft live preview                                                                    |

Composition root at subsystem root wires columns + values + preview — not a peer
`authoring/` family.

## Import rules

| Consumer                                | Required path                                                                 | Forbidden                                                        |
| --------------------------------------- | ----------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| **Cross-feature UI** (campaign hosts)   | `@/lib/table-builder/ui`                                                      | Subsystem barrel; deep family/`internal` paths                   |
| **Cross-feature domain** (`*.lib.ts`)   | `@/lib/table-builder/domain`                                                  | Any UI symbol; subsystem barrel; private lib modules             |
| **Content UI hosts**                    | `@/features/content/components/table-builder`                                 | Dashboard bridges; deep modal/values/columns/preview paths       |
| **Content domain** (`*.lib.ts`, libs)   | `@/features/content/lib/table-builder` (public `index.ts`)                    | UI barrel/bridge; private lib files                              |
| **Subsystem + lib insiders**            | Relative paths only                                                           | Subsystem barrel; other families’ `internal/**`                  |
| **Content feature `index.ts`**          | No table-builder re-exports                                                   | —                                                                |

Domain bridge [`@/lib/table-builder/domain`](../../../../lib/table-builder/domain.ts)
re-exports **only** the content lib public entry.
UI bridge [`@/lib/table-builder/ui`](../../../../lib/table-builder/ui.ts)
re-exports **only** the subsystem barrel.

## ValuesPane lifecycle

`TableBuilderValuesPane` is a thin `HostConfigProvider` + `FormProvider` +
`TableBuilderValues` shell. It does **not** own Zod resolver, host-config
assertion, unsaved navigation, save/delete, or extended dock — **hosts own
validation and persistence** when composing ValuesPane (e.g. spellbook
`validateDraftBeforeSave` before save). Do not silently push full Modal
lifecycle into ValuesPane.

## Enforcement (dashboard)

Factory helpers (`buildBarrelReexporterGuard`,
`buildPreferredPublicAliasBarrelRestriction`, `mergeRestrictedImportOptions`) in
[`eslint/subsystem-boundaries.js`](../../../../../eslint/subsystem-boundaries.js)
with table-builder overlays in
[`eslint.config.js`](../../../../../eslint.config.js).
Matrix: `src/test/table-builder-enforcement-eslint-guard.test.ts` via
[`eslint-guard-harness.ts`](../../../test/eslint-guard-harness.ts).

## Deferred

- [`components/tables/`](../tables/) wholesale reorg (sibling read UI; separate initiative)
- Inset-gate → shared empty-well primitive
- Full three-tier ESLint on every private lib module beyond public-entry overlays