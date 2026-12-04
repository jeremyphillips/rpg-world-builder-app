# Master–detail components

Shared list + detail rails for form-embedded field arrays and independently persisted nested resources.

## Public vs internal

| Layer                  | Location                                | Who may import                                                                          |
| ---------------------- | --------------------------------------- | --------------------------------------------------------------------------------------- |
| **Subsystem-public**   | `index.ts`                              | Feature tabs, monster hand-rolled editors, tests/stories outside this folder            |
| **Subsystem-internal** | `editor/master-detail-editor-shell.tsx` | `editor/master-detail-editor-panel.tsx` and `nested-resource/` only (ESLint-enforced)   |
| **Family-private**     | `*/internal/`                           | Sibling production modules under the same family (`list/`, `editor/`, `form-embedded/`) |

Do **not** import the subsystem barrel (`index.ts`) from inside this folder — use relative paths between families.

## Families

- **`form-embedded/`** — RHF field-array composite (`FormEmbeddedMasterDetailEditor`).
- **`nested-resource/`** — Nested API adapter (`NestedResourceMasterDetailEditor`).
- **`list/`** — Collection rail (`MasterDetailListPanel` + scroll/sort internals).
- **`editor/`** — Detail rail (`MasterDetailEditorPanel`, delete dialog, shell, detail-body internals).
- **`master-detail-grid.tsx`** — Shared responsive grid shell at subsystem root.

## CSS

Global list chrome ships via `apps/dashboard/src/index.css`:

- `list/internal/list-chrome.css`
- `list/internal/list-scroll.utilities.css`

Do not import those stylesheets from feature code.

## Verification artifacts

Subsystem-root `__tests__/`, `__stories__/`, and `__snapshots__/` remain flat until Phase 4 nesting. Colocated specs beside moved internals live under `editor/internal/` and `list/internal/`.
