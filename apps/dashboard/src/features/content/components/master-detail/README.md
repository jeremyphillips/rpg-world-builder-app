# Master–detail components

Shared list + detail rails for form-embedded field arrays and independently
persisted nested resources. **Convention SSOT:**
[directory-organization.md § Complex component organization](../../../../../../docs/directory-organization.md#complex-component-organization).
**Pipelines and DTOs:**
[`lib/master-detail`](../../lib/master-detail/README.md).

## Three consumption tiers

| Tier                   | Modules                                                                            | Who may import                                                                                           |
| ---------------------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| **Subsystem-public**   | Re-exports in [`index.ts`](./index.ts) — see table below                           | Feature tabs, monster hand-rolled kits, tests/stories **outside** this folder — **barrel only** (ESLint) |
| **Subsystem-internal** | [`editor/master-detail-editor-shell.tsx`](./editor/master-detail-editor-shell.tsx) | `editor/master-detail-editor-panel.tsx` and `nested-resource/` only (path allowlist)                     |
| **Family-private**     | `*/internal/**` (and shell CSS under `list/internal/`)                             | Sibling production modules under the **same** family only                                                |

**Dependency rules**

- Outside this folder → `@/features/content/components/master-detail` (or relative
  `components/master-detail/index`) — never deep family paths or `internal/**`.
- **Inside** this folder → **relative** imports between families; **never** the
  subsystem barrel (cycle and false-public guard).
- Cross-family → another family’s `internal/**` is forbidden.
- Production modules here stay **domain-neutral** — mount domain providers through
  [`facing/`](../../facing/) and
  [`primary-fields-host/`](../../primary-fields-host/), not feature trees under
  `content/<domain>/`.
- Interactive UI → `lib/master-detail/*` for hooks/DTOs; do not duplicate lib types
  in components for external consumers.

## Subsystem-public surface (`index.ts`)

| Export                                                             | Family             | Notes                                                                                                                                                                                                      |
| ------------------------------------------------------------------ | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `FormEmbeddedMasterDetailEditor`                                   | `form-embedded/`   | RHF field-array composite                                                                                                                                                                                  |
| `NestedResourceMasterDetailEditor`                                 | `nested-resource/` | **Restricted consumer** — on barrel for one import site; ESLint `importNames` allowlists [`class-subclasses-tab`](../../../classes/components/class-subclasses-tab.tsx) only (+ this `index.ts` re-export) |
| `MasterDetailGrid`                                                 | root               | Responsive grid shell                                                                                                                                                                                      |
| `MasterDetailListPanel` (+ list types / `MasterDetailAcquisition`) | `list/`            | Collection rail; accepts domain `AcquisitionMenuDescriptor` + `onSelectItem`, adapts via `adapt-master-detail-acquisition.ts` at the list boundary                                                         |
| `MasterDetailEditorPanel`, `MasterDetailDeleteDialog`              | `editor/`          | Detail rail + shared delete dialog                                                                                                                                                                         |

Do **not** export `MasterDetailEditorShell` — shared identity chrome stays
subsystem-internal.

## Families

- **`form-embedded/`** — field-array composite; private `internal/` for editor body
  hook and campaign-access dialog fields.
- **`nested-resource/`** — nested API adapter (subclasses today); composes shell via
  relative import.
- **`list/`** — collection rail + scroll/sort/layout internals.
- **`editor/`** — detail rail, delete dialog, shell (subsystem-internal), detail-body
  and chrome in `internal/`.
- **`master-detail-grid.tsx`** — shared grid at subsystem root.

Detail-body anatomy and primary host →
[master-detail-detail-body.md](../../../../docs/master-detail-detail-body.md).

## CSS

Global list chrome is wired in `apps/dashboard/src/index.css` (not feature imports):

- `list/internal/list-chrome.css`
- `list/internal/list-scroll.utilities.css`

Family-private stylesheets are **documented** here and in `index.css`; ESLint does
not trace `@import` graphs.

## Verification artifacts

Nested under each family: `__tests__/`, `__stories__/`, `__snapshots__/` beside the
modules they own. Subsystem-root `__tests__/` / `__stories__/` hold only
**cross-family** contracts (layout variants, title acquisition, content-top inset).
Policy → [verification-artifacts.md](../../../../../../docs/verification-artifacts.md).

## Availability invariant (B8 shell)

`MasterDetailEditorIdentity` always carries `availabilityCapability`. Only
`lib/master-detail/availability/resolve-master-detail-availability-capability.ts`
constructs supported kinds from collection `access` registration and live row
bindings. `MasterDetailEditorShell` owns overflow placement (shared
`DropdownMenuToggleItem` for booleans, command for access settings), unavailable
header status, and sealed dialog hosts. Consumers pass closed
`rowMenuExtensions` (today: monster `moveGroup` only) — not arbitrary overflow
entries or legacy availability callbacks.

## Enforcement (dashboard)

[`eslint/subsystem-boundaries.js`](../../../../../eslint/subsystem-boundaries.js)
(`createSubsystemBoundaryGuards`) plus master–detail overlays in
[`eslint.config.js`](../../../../../eslint.config.js): external deep import ban,
in-subsystem barrel ban, cross-family `internal/**` ban, domain neutrality,
`NestedResource` barrel `importNames`, shell import allowlist. Matrix coverage:
`src/test/master-detail-enforcement-eslint-guard.test.ts` via
[`eslint-guard-harness.ts`](../../../../test/eslint-guard-harness.ts). Not
promoted to `@rpg/config` yet.
