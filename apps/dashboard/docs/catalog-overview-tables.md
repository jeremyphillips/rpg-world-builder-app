# Catalog overview tables

Non-content catalog lists (NPCs, homebrew vocabulary, and similar) share the
`CatalogOverviewTable` shell in `src/lib/data-table/`. Campaign **content**
lists keep `ContentOverviewTable` for discovery policy, bulk selection, and
campaign-access chrome.

Both policy shells compose the neutral `OverviewTableFrame` — shared table
chrome with slots for `filterRegion`, `resultSummary`, `leadingActions`, and
`trailingActions`. The frame builds `DataTableUtilityBar` and passes it through
`DataTable.utilityStrip`.

## Layer contract

| Layer                 | May own                                                              | Must not own                                    |
| --------------------- | -------------------------------------------------------------------- | ----------------------------------------------- |
| `@rpg/contracts`      | Domain types, list enrichment DTOs (e.g. `ClassListItem.subclasses`) | React, tooltip copy with entity names           |
| `features/*`          | `resolve*SummaryItems`, column defs, filters, labels                 | Ad-hoc link/badge styling                       |
| `src/lib/data-table/` | Column recipes, generic aria, shell wiring                           | Subclass/class feature/species trait vocabulary |
| `@rpg/ui`             | `CollectionSummaryCell`, counter chrome, generic pluralization props | RPG schemas, subclass/feature/trait traversal   |

`CollectionSummaryCell` receives `singularLabel` / `pluralLabel` from feature
column defs (e.g. `"subclass"`, `"subclasses"`). The shared cell never imports
contracts or knows entity kinds.

## Architecture

```text
Neutral layer (src/lib):        Policy shells (features / src/lib):
  OverviewTableFrame              CatalogOverviewTable
  OverviewTablePreferences        ContentOverviewTable
  OverviewTableQueryState         future CharacterOverviewTable
  OverviewTableUtilityLayout      future PublicOverviewTable
```

Shared modules:

| Module                      | Path                                          | Role                                                      |
| --------------------------- | --------------------------------------------- | --------------------------------------------------------- |
| `OverviewTableFrame`        | `src/lib/data-table/overview-table-frame.tsx` | Table chrome, slots, `DataTable` wiring                   |
| `createOverviewPreferences` | `src/lib/overview-preferences/`               | Per-consumer prefs storage (visibility, order, page size) |
| `useOverviewQueryState`     | `src/lib/overview-query-state/`               | URL or local filter/sort/page sync                        |

### State ownership

| State                     | Owner                                              |
| ------------------------- | -------------------------------------------------- |
| Column visibility / order | Preferences (localStorage)                         |
| Density                   | Preferences — content-only opt-in                  |
| Page size                 | Preferences                                        |
| Search / filter / sort    | URL query state                                    |
| Current page              | URL query state or transient — **not** preferences |
| Row selection             | Transient component state                          |

Page **index** is never persisted in preferences — only page **size**.

## When to use each shell

| Shell                  | Use for                                                                                   |
| ---------------------- | ----------------------------------------------------------------------------------------- |
| `ContentOverviewTable` | Campaign content overviews — filters, bulk selection, campaign access, two-line name cell |
| `CatalogOverviewTable` | Non-content lists — utility strip, column prefs, optional `FilterBar` slot                |
| `OverviewTableFrame`   | Direct composition when a policy shell is not needed (e.g. future public tables)          |

`CatalogOverviewTable` composes `OverviewTableFrame` with:

- `DataTableFilterChrome` (via `CatalogOverviewFilterChrome`) when `filterSchema` is provided — compact datatable filter composition with floating selects, primary `FilterBar`, and an **Additional filters** disclosure when advanced fields exist. `{N} active` counts advanced fields that differ from their defaults. **Clear filters** resets primary and advanced together. Open/closed state is `advancedOpen` in overview preferences only.
- `PrimaryFilterBarRegion` — primary-only lists; same chrome, no advanced disclosure.
- `PrimaryFilterPanel` (messages/notifications) — **not** datatable chrome: composes `FilterChromeProvider` + low-level `DataTableFilterRegion` + active chips with per-field select layout.
- `ResultSummary` on utility bar row 1
- Column visibility on utility bar row 2
- Column visibility/order prefs (`catalog-overview-preferences.ts`)

NPC overview is the reference consumer: class/species columns, URL-synced equals
filters from `CharacterBuildCatalogIndex`, and no summary column.

Homebrew vocabulary (`creature-types`) uses `CatalogOverviewTable` with per-set
`tableKey` — same shell pattern as NPCs, no content-feature imports.

## `OverviewTableFrame` boundary

The frame **owns**:

- Table chrome and spacing
- Column visibility placement (via utility slot)
- Preference integration (passed through to `DataTable`)
- Utility-bar layout (`DataTableUtilityBar` via summary / leading / trailing slots)
- Toolbar slot (`filterRegion` above the table)
- Table rendering (`DataTable` wiring)
- Empty-result state presentation
- Row/cell styling hooks

The frame **must not own**:

- Domain filters or filter schemas
- URL parameter schemas
- Selection semantics beyond passthrough props
- Bulk actions
- Campaign availability copy (nouns / empty-state messaging)
- Authorization (public/private)
- Loading and errors
- Server fetching
- Formatted count language, content name cells, discovery suppression

### Campaign availability chrome (opt-in)

When a filter schema declares explicit availability metadata, `CatalogOverviewTable`
automatically wires hidden-unavailable counts and Show/Hide actions:

```ts
createFilterSchema(fields, {
  availability: { isAvailable: (row) => row.status === 'active' },
})
```

- **`availability.isAvailable`** is the SSOT for scope math — not inferred from filter field ids.
- Unresolved system overlay overview rows use `contentOverviewSchemaRowIsCampaignAvailable` and
  `contentOverviewRowCampaignAvailabilityFilterValue` (dashboard `content-availability-table.lib`) —
  they are outside available/unavailable buckets, stay visible on the default available filter, and
  must not be classified via synthetic row `campaignAccess.available`. Synthetic `dm_only` on those
  rows is presentation metadata only; list `overlayFailures` authorization lives on the API
  (`filterOverlayFailuresForListViewer`).
- The shell renders count + action chrome only; feature pages supply nouns via
  `availabilityEmptyState` when the filtered table is empty but hidden unavailable rows exist.

Content overviews keep feature-owned empty-state copy; vocabulary uses the same pattern.

### Client-data assumption

`OverviewTableFrame` receives a resolved client-side row collection. Server-driven
sorting, filtering, and pagination are outside the current contract and would
require controlled table-state props. Avoid APIs that imply the frame always
owns filtering and pagination.

### Loading / error ownership

Routes or page shells own loading, error, permissions, and empty-fetch states.
The table frame receives resolved data and owns only empty-result presentation.

| State                            | Owner                                                      |
| -------------------------------- | ---------------------------------------------------------- |
| "Could not load classes"         | Page/load boundary (`PageLoadState` / `OverviewPageShell`) |
| "No classes exist"               | Table empty state                                          |
| "No classes match these filters" | Filtered table empty state                                 |

Do not add `isLoading`, `error`, or skeleton behavior to the generic table API.

### Public-readiness constraints

- No assumption that rows have actions
- No assumption that column preferences are enabled
- No dependency on authenticated campaign context
- No requirement for selection or utility controls
- Empty toolbar and empty utility slots collapse cleanly
- Semantic table markup and captions remain valid without admin chrome
- Links and names are supplied by consumers, not resolved by the table layer

A public surface composes `OverviewTableFrame` directly or through a future
`PublicOverviewTable`. Admin-only behavior must never be required by the frame.

### Character-shell decision (recorded, not built)

NPCs use `CatalogOverviewTable` while character overviews remain simple
catalog-style lists. Introduce `CharacterOverviewTable` only when multiple
character surfaces require shared character-specific policy.

## Page shell

`OverviewPageShell` (`src/components/layout/page/overview-page-shell.tsx`) composes
`PageShell width="full"` + `PageHeader` + `PageLoadState` for overview routes. Content lists
use `ContentOverviewShell` (campaign-manager "New" gating). NPC overview uses
`OverviewPageShell` directly with custom route actions.

## Collection summary convention

Array-backed overview columns use `buildCollectionCountColumn` in
`column-builders.tsx`:

- **Trigger** — compact sortable count (`CollectionSummaryCell` quiet counter chrome)
- **Tooltip** — bounded name list on hover/focus; `+N more` when truncated
- **Empty** — non-interactive `—` (no tooltip)
- **Sort** — numeric count via `getCount`; preserve authored order in tooltip
  (`sortItems: false` unless caller opts in)
- **Badges** — reserved for semantic state, not collection counts

Domain adapters (`resolveSubclassSummaryItems`, `resolveSpeciesTraitSummaryItems`,
etc.) live beside feature column defs. Promote to a popover when entries need
links, grouping, scrolling, or rich `secondary` metadata.

## Customization filter (content overviews)

`ContentOverviewTable` adds a **Customization** advanced filter for **overlay-participant**
content types (classes, monsters, spells, species, feats, equipment hub and per-family lists,
skill proficiencies). Organizations and locations are excluded (homebrew-only).

| Piece                  | Owner                                                                                                                                   |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Filter field + default | Feature `*FilterSchema` via `content-overview-filter-schema.ts` — option vocabulary from contracts `CONTENT_CUSTOMIZATION_FILTER`       |
| Row predicate          | `matchesContentCustomizationFilter` (`@rpg/contracts`) on enriched list rows                                                            |
| UI placement           | **Additional filters** disclosure (with Catalog layer, Status, Campaign availability) — filter runs before pagination and result counts |

Options: **All**, **Modified**, **Unmodified**. Rows in customization state `unresolved` match **All** only (no **Modified** / **Unmodified** match).

List **Catalog layer** column uses `ContentCatalogLayerBadge` so system rows show **System · Modified** when `customization.state === 'modified'`. Managers only; see [entity-surfaces.md § Campaign customization surfaces](./entity-surfaces.md#campaign-customization-surfaces-managers).

Tests: `content-overview-customization-filter-order.test.tsx`, `customization-acceptance-matrix.test.tsx`, `customization-pilot-proxy.browser.test.ts` (dev proxy spot-check).

## Related

- Content overview tables: [content-overviews.md](./content-overviews.md)
- Column builders and DataTable recipes: [feature-conventions.md § DataTable](./feature-conventions.md#datatable-column-recipes)
- `CatalogOverviewTable` module: `src/lib/data-table/catalog-overview-table.tsx`
- `OverviewTableFrame` module: `src/lib/data-table/overview-table-frame.tsx`
