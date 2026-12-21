# content (dashboard feature)

World-building content the DM authors and reuses across campaigns. This is one
feature (one ESLint boundary element) made of several content-type sub-areas:

| Sub-area                                       | Responsibility                                      |
| ---------------------------------------------- | --------------------------------------------------- |
| [`species`](./species)                         | Playable species / ancestries                       |
| [`classes`](./classes)                         | Character classes                                   |
| [`spells`](./spells)                           | Spells and their descriptions                       |
| [`skill-proficiencies`](./skill-proficiencies) | Skills and proficiencies                            |
| [`equipment`](./equipment)                     | Unified equipment catalog (weapons, armor, gear, …) |
| [`locations`](./locations)                     | Places in the world (regions, sites, maps)          |
| [`organizations`](./organizations)             | Factions, guilds, governments, and similar groups   |
| [`monsters`](./monsters)                       | Monsters / statblock entries                        |

Sub-areas are folders inside this feature, not separate boundary elements, so
imports between them are unrestricted. Anything outside `content` must import
through this folder's `index.ts`.

Folder layout and the feature-boundary rule are documented in
[feature-structure.md](../../../docs/feature-structure.md) and
[feature-conventions](../../../docs/feature-conventions.md).

## `lib/`

Shared content UI and data helpers live under [`lib/`](./lib/) in concern
subfolders (see [feature-structure § Parent `content/lib/`](../../../docs/feature-structure.md#parent-contentlib-subfolders)).
Each sub-area also keeps domain UI config in its own `lib/` — overview table
column recipes (`*-overview-columns.tsx`, co-located stories) alongside stat-row
builders (`*-stat-rows.ts`).

```text
lib/
  fixtures/         # STORY_* IDs, pick*() catalog helpers
  forms/            # cross-type form infra — see forms/README.md
                    #   registry/, validation/, fields/, mechanics/, grants/{equipment,proficiency}/
                    #   shells/{layout,create,edit,host,submit,session}/
                    #   root seam: organization-form-projection.ts
  form-options/     # Level, rich-text link options
  overview/         # List shell, table config, source badge; hooks/ subfolder
                    #   overlay-unresolved synthetic rows: presentation-only (API owns failure visibility)
  equipment/lib/    # equipment-family-overview-filter.lib — ruleset gates before classifying
                    #   overlay failures by seed kind; ruleset lookup failure with overlay rows
                    #   shows a warning and unclassified failure rows (not a full-page error)
  detail/           # page/, metadata/, section/, row/ — see feature-structure.md
  master-detail/    # Embedded array editor infra
  tables/           # Neutral TableGridPresentation + contract projectors — see tables/README.md
  table-builder/    # Authoring drafts, host config, draft projectors — see table-builder/README.md
  list/             # List API/query factories, content client
  entity/           # summary/ → anatomy/ → surfaces/ (drawer/, cards/, catalog/ — see feature-structure.md)
  relationship/     # Cross-content relationship UI; core/, list/, drawer/, nested-create/, location-connection/ — see relationship/README.md
  campaign-access/  # Campaign availability; overview/ row chrome; bulk/ actions
  delete/           # Deletion blocked dialog + usage-blocked list
  demotion/         # Demotion blocked dialog
  duplication/      # Duplicate-content dialog
  usage/            # Entry usage references section
  customization/    # Campaign overlay transparency UI — queries, sections, drawer (see below)
  utils/            # title-case, sortable-array-move, other small helpers
```

Root-level files are limited to cross-type vocabulary (`content-type-labels.ts`,
`labels.ts`). Public entity surfaces export from [`index.ts`](./index.ts) by semantic owner module.

### Campaign customization (`lib/customization/`)

Managers reviewing persisted **system overlay** edits consume Plan A list-row
`customization` summaries and `OverlayChangeSet` entries only through this module —
no consumer recounts or compares raw values.

| Concern      | Entry                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Data         | `useContentCustomization`, `useContentResetAvailability`, `useResetContentCustomization`                                                   |
| Presentation | `describeCustomizationEntry`, `formatCustomizationSummary`, `resolveCustomizationSections` (`pathOwners` on each adopted `ContentFormDef`) |
| Components   | `ContentCatalogLayerBadge`, `CampaignChangesCard`, `CampaignChangesDrawer`, `ViewChangesAction`, `ResetToSystemDefaultsDialog`             |
| Wiring       | `content-edit-customization-surface.tsx`, `content-customization-drawer-host.tsx`, overview column/filter via `content-table-config.tsx`   |

**Adopted types (initial release):** pilots — classes, monsters, spells; rollout —
species, feats, equipment (hub + families), skill-proficiencies. **Excluded:**
organizations, locations.

**Documented limitations:** subclass customization UI deferred (class surfaces show
class-owned changes only); no UI for `unresolved` customization state (list filter
**All** only); rich-text drawer values are four-line plain-text excerpts without expand.

Docs: [card-guide § Campaign changes card](../../../docs/card-guide.md#campaign-changes-card-system-content-overlays), [entity-surfaces § Campaign customization](../../../docs/entity-surfaces.md#campaign-customization-surfaces-managers), [drawer-shell § Campaign changes drawer](../../../docs/drawer-shell.md#campaign-changes-drawer), [catalog-overview-tables § Customization filter](../../../docs/catalog-overview-tables.md#customization-filter-content-overviews).

Verification: `customization-acceptance-matrix.test.tsx`, `pilot-customization-surface-parity.test.tsx`, `rollout-customization-*`, `customization-compositions.test.tsx`; dev proxy `customization-pilot-proxy.browser.test.ts` when `pnpm dev` is up ([agent-browser.md](../../../docs/agent-browser.md)).

Catalog list
fetching for top-level content types (classes, species, weapons, etc.) is wired
through [`createContentListApi`](./lib/list/create-content-list.ts) and
[`createContentQueryHook`](./lib/list/create-content-list.ts) — each sub-area's
`api/*-api.ts` and `hooks/use-*.ts` pair delegates to those factories. Nested
resources (e.g. subclasses under a class) stay hand-written until a second
nested list pattern appears.

Create/update mutations use [`createContentMutationHooks`](./lib/list/use-content-mutations.ts)
the same way: each sub-area's `hooks/use-*.ts` exports aliased
`useCreate*` / `useUpdate*` hooks at module level. Generic create/edit shells
call [`useContentWriteMutation`](./lib/list/use-content-mutations.ts) with the
registered `ContentFormDef` (including optional `invalidateQueryKeys` — classes
also refresh skill proficiencies). [`locations/`](./locations) and future sub-areas
(`monsters/`) follow the same list + mutation factory pattern in their
`hooks/use-*.ts`.

Class [`ClassFeatureItem`](./classes/components/detail/class-feature-item.tsx) rows render level + name headings inline
via local `featureHeading()` (no separate formatter module); stored feature
descriptions are body-only HTML (`<p>`, `<strong>` subsections).

## Tabbed create/edit forms

Class and species create/edit shells use [`TabbedForm`](../../../packages/ui/docs/forms.md)
when a `ContentFormDef` exposes `buildTabs`. Form `lib/` file naming, split
rules, and per-type alignment status:
[form-lib-conventions.md § Inventory](../../../docs/form-lib-conventions.md#content-catalog-inventory).
Other content types still use a single-page `<Form>`. See the TabbedForm validation note in `forms.md` if Save
fails without a visible error — check inactive tabs.

Detail and overview authoring controls (Edit, New, row actions) are gated by
[`useCanManageCampaign`](./campaign/hooks/use-can-manage-campaign.ts) — owner or
co-owner membership from `GET /api/campaigns`. Create/edit routes use
[`ContentAuthoringGate`](./lib/forms/shells/layout/content-authoring-gate.tsx) for the same check.

## Table-builder authoring

Progression/general table **authoring** is sealed under
[`components/table-builder`](./components/table-builder/) (subsystem barrel for
in-feature UI). **Read** grids/views stay in
[`components/tables`](./components/tables/). Shared contract projection →
[`lib/tables`](./lib/tables/); draft/host config →
[`lib/table-builder`](./lib/table-builder/). Cross-feature campaign hosts use
`@/lib/table-builder/ui` and `@/lib/table-builder/domain`. Import tiers and
ValuesPane host-owned validation →
[`components/table-builder/README.md`](./components/table-builder/README.md).

## Master-detail abstraction

Campaign-derived inactive state (badges + alerts) →
[availability.md](../../../docs/availability.md). Provenance, persistence, and
captions → [master-detail-metadata.md](../../docs/master-detail-metadata.md).

Long embedded arrays (where each row is itself a heavy form) can render as a
list + detail editor instead of a tall stack, via shared, type-agnostic pieces.

**UI entrypoints:** import from
[`components/master-detail`](./components/master-detail/index.ts) only (see
[`components/master-detail/README.md`](./components/master-detail/README.md)).
Lib pipelines below stay under `lib/master-detail/`.

| Piece                                                                                                                               | Role                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`useMasterDetailArray`](./lib/master-detail/field-array/use-master-detail-array.ts)                                                | Binds to a parent-form field array (`useFieldArray`); tracks selection by stable RHF field id, delete-confirm flow, optional `normalizeOrder(compareRows)`, and validation surfacing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| [`useEmbeddedMasterDetailRows`](./lib/master-detail/embedded/use-embedded-master-detail-rows.ts)                                    | Projects one embedded field array into list rows, selected identity, issue counts, and delete/availability dialog props. Shared by the form composite and monster actions. Requires `rowTitle`; captions come from `resolveEmbeddedListDisplay` (`captionContentKey` + `captionFacts`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| [`resolveMasterDetailRowTitle`](./lib/master-detail/metadata/master-detail-row-title.ts)                                            | Strategy-only row title contract (`authored` \| `override` \| `readonly`, optional per-row `resolveRowTitle`). List and detail share one resolver; inline header omission follows `inlineTitle.field` on relative row keys.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| [`useMasterDetailCollectionAvailability`](./lib/master-detail/collection-availability/use-master-detail-collection-availability.ts) | RHF-free filter, combined-row counts, and Show/Hide over `MasterDetailAvailabilityPresentation` rows.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| [`resolveMasterDetailSourceLabel`](./lib/master-detail/metadata/resolve-master-detail-source-label.ts)                              | Caption words for `system`, `homebrew`, and `unsaved`. Facts stay on the meta object; this only names the token a surface shows.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| [`MasterDetailListPanel`](./components/master-detail/list/master-detail-list-panel.tsx)                                             | Bordered collection rail: fixed chrome outside a flex-capped shell; compact `InteractiveList` rows scroll flush inside the bleed panel without a scrollbar gutter. Selection is the domain row id (`selectedItemId` / `onSelectItem`). Optional flat-rail `onListMove` enables drag-to-reorder handles when more than one row is visible. Optional `groups` renders one nav, one scrollport, one count supplement, and a per-group add control. One resolved `--master-detail-shell-max-block-size` fallback drives min-height floors and baseline `max-height`; in-container tighten uses scroll-column `cqh` without invalidating the fallback. Sticky `top` offsets with `--rpg-form-sticky-tabs-block-size`. `FormStickyScrollBody` clip prevents painting into the docked footer. Definite-host `--master-detail-list-max-block-size` overrides take priority. |
| [`MasterDetailEditorPanel`](./components/master-detail/editor/master-detail-editor-panel.tsx)                                       | Bordered detail rail when a row is selected; transparent centered empty state (Sparkles icon + vocab-driven heading/subhead) when nothing is selected. Optional line-3 broad campaign availability + **Change** and selected-row issue count via editor-internal status row, overflow actions, duplicate, delete, `contextNotice` (notices), shell-owned `facing`, and family-private detail body (`FormRhythmStack`: leading fields → facing → primary fields). The typed `spellPicker` integration wraps primary fields via [`StructuredPrimaryFieldsHostPanel`](./primary-fields-host/). Detail: [master-detail-detail-body.md](../docs/master-detail-detail-body.md).                                                                                                                                                                                           |
| [`MasterDetailDetailFormScope`](./lib/master-detail/detail-body/master-detail-detail-form-scope.tsx)                                | Floors `FormSectionContext.namedGroupDepth` for master-detail detail columns (subsection legend typography). Wired by `MasterDetailEditorPanel` and `NestedResourceMasterDetailEditor`. Standalone detail `FormItems` should reuse this scope rather than `headingScale` on shared builders.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| [`MasterDetailDeleteDialog`](./components/master-detail/editor/master-detail-delete-dialog.tsx)                                     | Shared `ConfirmDialog` wrapper for row removal.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| [`buildEmbeddedMasterDetailListItem`](./lib/master-detail/embedded/build-embedded-master-detail-list-item.ts)                       | Builds a list row from resolved provenance and persistence plus caller-supplied kind, section, and eyebrow. Callers cannot replace those resolved facts.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| [`resolveEmbeddedRowMeta`](./lib/master-detail/embedded/resolve-embedded-row-meta.ts)                                               | Derives provenance from the frozen system-origin ids, persistence from the latest saved ids, delete-lock, and availability.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| [`projectMasterDetailCaption`](./lib/master-detail/metadata/master-detail-item-meta.ts)                                             | Projects list and detail captions from `MasterDetailItemMeta` caption facts. Sole caller of `joinInlineMetadata` for MD captions — see [master-detail-metadata.md](../../docs/master-detail-metadata.md).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| [`resolveEmbeddedListDisplay`](./lib/master-detail/embedded/resolve-embedded-list-display.ts)                                       | Dispatches family `resolve*CaptionFacts` by `contentKey` and binds `resolveMasterDetailRowTitle` for display-ready list row titles.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| [`isEmbeddedRowSystemLocked`](./lib/master-detail/embedded/is-embedded-row-system-locked.ts)                                        | Shared delete-lock policy when embedded rows have no per-row `source`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| [`resolveMasterDetailRowKey`](./lib/master-detail/embedded/resolve-master-detail-row-key.ts)                                        | List/persisted row identity for embedded projection (`row.id` else RHF `field.id`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| [`FormEmbeddedMasterDetailEditor`](./components/master-detail/form-embedded/form-embedded-master-detail-editor.tsx)                 | Composite wiring for form-embedded arrays: rows hook + collection hook + list + detail + delete dialog over the parent form. Optional `leadingContent`, `makeItemDefaults`, `onAdd`, `addControl` (acquisition menus), and flat-rail `listReorder` (calls `editor.move`). Duplicate copies the selected row as a new homebrew id with no provenance.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| [`NestedResourceMasterDetailEditor`](./components/master-detail/nested-resource/nested-resource-master-detail-editor.tsx)           | Composite for independently persisted nested API resources (subclasses today; barrel export restricted to subclasses tab): shared grid/list/shell chrome with domain-owned `renderDetail`, id-based selection, and overflow delete/duplicate passthrough. Its `renderShell` callback can place the header and body inside the selected resource’s form session so the shared title editor binds to a root-level field. Does not fetch, mutate, save, or bind to RHF field arrays.                                                                                                                                                                                                                                                                                                                                                                                   |
| [`MasterDetailGrid`](./components/master-detail/master-detail-grid.tsx)                                                             | Shared grid wrapper (`items-start`, `md:grid-cols-3` → **1/3 list rail + 2/3 detail**). Defines `--master-detail-list-max-block-size` (default `28rem`); hosts may override with a definite length. The list utility resolves `--rpg-content-top-inset` from app chrome, `--rpg-page-heading-inset`, and `--rpg-form-docked-scroll-top-chrome-inset`. Docked shells publish that form-chrome variable and `--rpg-content-bottom-inset`.                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `MasterDetailEditorShell` (`editor/master-detail-editor-shell.tsx`)                                                                 | **Subsystem-internal** — not on the barrel. Shared identity chrome for editor panel and nested-resource composite only.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |

**Row titles and captions:** use `rowTitle` on `FormEmbeddedMasterDetailEditor` and
`useEmbeddedMasterDetailRows`. Display titles flow through `resolveMasterDetailRowTitle` →
`projectContentRowDisplayTitle` (`@rpg/contracts`). Caption facts are structured domain
values on `MasterDetailItemMeta` (`captionContentKey`, `captionFacts`); format with
`projectMasterDetailCaption`. See [master-detail-metadata.md](../../docs/master-detail-metadata.md).

**Row identity and acquisition:** embedded rows use one snapshot
[`readEmbeddedFieldArrayRow`](./lib/master-detail/embedded/resolve-embedded-field-array-row.ts)
(`getValues` then `useWatch`) for list and detail. Title `initialEdit` requires
`rowReady` (materialized row object). Inline title React keys and input ids use
stable RHF `field.id`; [`resolveMasterDetailRowKey`](./lib/master-detail/embedded/resolve-master-detail-row-key.ts)
remains for list ids and campaign context only. `useMasterDetailArray.lastAddedFieldId`
is the single add intent; `acknowledgeAcquisition(fieldId)` clears only on a
matching id after inline title focus or body-field focus.
Detail `FormItem.name` values under `MasterDetailEditorPanel` are **row-relative**
(`name`, `overrides.sizes`); the panel applies `${fieldName}.${index}`. Slots call
[`useMasterDetailRowPrefix()`](./lib/master-detail/detail-body/use-master-detail-row-prefix.ts).
**Removed after Milestone A (monster pipeline adopters):** `MONSTER_FORM_UNTITLED_TITLE`,
`resolveMonsterTraitHeaderIdentity`, `monsterTraitListTitle`, `monsterActionHeaderName`.
Action list titles use `monsterActionRowDisplayTitles` (`resolveMasterDetailRowTitle` + `projectContentRowDisplayTitle`).

`FormEmbeddedMasterDetailEditor` is presentation-only over the parent form, so
global save and validation are unchanged. Use it for the standard traits/features
pattern. Use `NestedResourceMasterDetailEditor` when rows are independently
persisted nested resources with domain-owned fetch/save/delete (subclasses on
**ClassSubclassesTab**). Pass `leadingContent` when a tab needs extra fields above
the grid (e.g. species **Heritage** scalar header, classes **Character creation**
choose count). Compose the lower-level pieces directly only when you need layout
that does not fit either composite.

`useMasterDetailArray` resolves validation errors for nested dot paths (e.g.
`heritage.options`) so error badges and auto-select work on inner lists.

**Action ownership:** the list rail owns collection actions (**Add**, including a
per-group add control on a grouped rail). Item mutation and destructive actions
live on the detail overflow menu (**Duplicate**, **Delete**, plus consumer
entries such as **Move to**). Prevents those controls from leaking onto list rows.

**Ordering:** domain policy, not presentation. The hook exposes
`normalizeOrder(compareRows, { appendFieldId })` with stable equal-key ordering;
callers decide when to invoke it. Class Features normalizes by level after add
and after the selected row's level commit only — editing name/description/grants
must not reorder. Monster **Defined forms** (`listReorder` on `FormEmbeddedMasterDetailEditor`) uses drag-to-reorder on the flat list rail. Other embedded-array consumers stay append-only unless they opt into `listReorder`.

`FormEmbeddedMasterDetailEditor` requires separate `listTitle` (visible header),
`ariaLabel` (nav accessible name), and `itemNoun` (`MasterDetailItemNounTerm` via
`defineMasterDetailItemNoun` — drives list/detail empty copy and delete labels).
`ContentFormCtx.embeddedSystemOriginRowIds` and `persistedIdentityRowIdsByPath`
drive distinct row metadata on system entities. The edit shell freezes API
`seedRowIdsByPath` as `embeddedSystemOriginRowIds` for seed-origin delete locks;
`loadContentEditFormState` derives `persistedIdentityRowIdsByPath` from the
effective entity and overlay policy. Persisted homebrew rows are therefore
marked persisted without becoming seed-origin, and remain deletable from the
detail overflow menu.

Scope notes:

- Class **Features**, class **Character creation**, species **traits**, and monster
  **traits** and **actions** use availability-only body rows
  (`access={{ kind: 'availability', fieldName: 'available' }}`).
- Species **heritage options** use body-embedded `campaignAccess`
  (`access={{ kind: 'campaignAccess', fieldName: 'campaignAccess', resolveParentAccess }}`)
  with the body-bound form adapter — not overlay PATCH.
- Starting-equipment packages still inherit parent access only.
- Subclass campaign access is persisted via the shared `ContentCampaignAccessModel`.
  Subclasses use `NestedResourceMasterDetailEditor` with shared master-detail
  availability primitives: stable rail counts + default-hide unavailable rows,
  broad header copy + **Change** opening `CampaignAvailabilityField`
  (`presentation: 'dialog'`), and the existing save session.
  Top-level edit shells coordinate body + access dirty state through a unified save session —
  see [campaign-access/README.md](lib/campaign-access/README.md) and
  [availability.md](../../../docs/availability.md#persisted-campaign-access-nested-master-detail).

`ContentFormCtx.entityCatalogLayer` (set by the create/edit shells) plus the
identity provenance fields above lets the editor derive per-row delete-locking when the
embedded element has no own `source` (e.g. protecting a system class's saved
features, starting equipment packages, species traits, or heritage options). The same
policy applies to subclasses via `isSubclassDeletable`
(`source === 'homebrew' || isDraftId`).
