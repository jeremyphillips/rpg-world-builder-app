# Master-detail metadata

List rows and detail headers share one resolved object for captions and titles. Domain code supplies **structured caption facts** and identity bindings; shared formatters project display strings.

Shared modules live under `lib/master-detail/metadata/` (title/caption/types) and
`lib/master-detail/embedded/` (`resolveEmbeddedListDisplay`, `resolveEmbeddedRowMeta`).

## Ownership (where code lives)

| Concern                  | Location                                                    | Role                                                                                 |
| ------------------------ | ----------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Row display title        | `projectContentRowDisplayTitle` (`@rpg/contracts`)          | `Unnamed <Noun>`, unresolved labels, authored/override names — no form editor state  |
| Title pipeline           | `resolveMasterDetailRowTitle`                               | Binds `resolveContentRowIdentity` + projector; optional `sourceName` and inline edit |
| Caption facts dispatch   | `resolveEmbeddedListDisplay`                                | Switches on `rowTitle.contentKey`; calls family `resolve*CaptionFacts`               |
| Caption formatting       | `projectMasterDetailCaption` (`master-detail-item-meta.ts`) | Only caller of `joinInlineMetadata` for list/detail captions                         |
| Section id on rows       | `assignMasterDetailSectionLabels`                           | Writes `sectionId` from configured list groups when `groups.length > 1`              |
| Persistence / provenance | `resolveEmbeddedRowMeta`                                    | `provenance`, `persistence` on `MasterDetailItemMeta`                                |

Family caption functions return raw domain values (kind ids, level numbers, counts, size ids) — never preformatted caption strings.

## `MasterDetailItemMeta`

```ts
interface MasterDetailItemMeta {
  provenance: 'system' | 'homebrew'
  persistence: 'new' | 'persisted'
  sectionId?: string
  captionContentKey?: ContentRowIdentityKey
  captionFacts?: MasterDetailCaptionFacts
}
```

`captionContentKey` + `captionFacts` replace the former `kindLabel`, `eyebrow`, and `summary` slots. The formatter maps facts to presentation segments (see below). Consumers must not pass formatted strings into meta.

### Caption fact payloads (`MasterDetailCaptionFacts`)

| Content key                                                    | Facts shape                      | Formatter output                                                                                             |
| -------------------------------------------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `class-features`                                               | `{ kind?, level? }`              | Classification via `CLASS_FEATURE_KIND_ENTRIES` (`custom` → `Custom`); level → list eyebrow + detail segment |
| `class-starting-equipment-options`                             | `{ itemCount, wealth? }`         | Measure via `formatStartingEquipmentOptionCompactSummary` (no kind prefix)                                   |
| `species-traits`, `species-heritage-options`, `monster-traits` | `{ kind? }`                      | Classification via `CONTENT_TRAIT_KIND_LABELS`                                                               |
| `monster-actions`                                              | `{ kind? }`                      | Classification via `getMonsterActionKindLabel`                                                               |
| `monster-defined-forms`                                        | `{ designatedTrueForm, sizes? }` | `True form` heading when designated; sizes via `formatCreatureSizeList` (not `Base statistics`)              |

Reference prose (`Uses …`, choose, unavailable) is **not** a caption fact. Resolved `Use X` stays on the identity name from action reference resolution.

### Precomposed fragments

A family resolver may assemble **one** atomic measure (for example equipment compact stats) inside `captionFacts` payload fields that the formatter turns into a single measure segment. They must not assemble kind + section + unsaved. `projectMasterDetailCaption` owns separators and ordering.

## `projectMasterDetailCaption`

```ts
projectMasterDetailCaption(meta, defaultName?: string): {
  listEyebrow?: string
  listCaption: string
  detailCaption: string
}
```

- **List eyebrow:** formatted level only (`formatCharacterLevelLabel`) when class-feature facts include `level`.
- **List caption:** `classification`, `measure`, `Unsaved?` — never section or `defaultName`.
- **Detail caption:** `defaultName?`, `level?`, `classification?`, `measure?`, `section?`, `Unsaved?`.

`Unsaved` comes from `resolveMasterDetailSourceLabel('unsaved')` when `persistence: 'new'`. Provenance (`system` / `homebrew`) is never shown in captions.

### Section on detail only

`assignMasterDetailSectionLabels` copies the owning group's `id` onto `meta.sectionId` when the panel passes **more than one** configured group (empty groups still count). When `groups.length <= 1`, section fields are stripped.

For `monster-actions`, `projectMasterDetailCaption` resolves `sectionId` through `monsterActionSectionHeading`. Empty configured groups still count toward multi-section detail captions.

Navigation captions never include section text.

### `sourceName` (not on meta)

Prior derived/default name shown in the detail caption while the author stores a different override. `resolveMasterDetailRowTitle` sets `sourceName` when the trimmed stored name differs from `resolvedDisplayNameDefaultName(identity)`. The shell passes it as the second argument to `projectMasterDetailCaption`:

```ts
projectMasterDetailCaption(identity.meta, identity.sourceName).detailCaption
```

Must not surface unresolved labels, pending empty defaults, System, Homebrew, or Unsaved. Unresolved/pending belong to identity status / validation chrome, not caption provenance.

## Title projection

Display titles always flow through `resolveMasterDetailRowTitle` → `projectContentRowDisplayTitle`. List row `title` from `resolveEmbeddedListDisplay` is already display-ready (`pipelineTitle: true`).

| `ResolvedDisplayName.source`                                        | Display title                                                                                     |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `incomplete`                                                        | `Unnamed <itemNoun>`                                                                              |
| `unresolved-reference`                                              | `MONSTER_ACTION_UNRESOLVED_REFERENCE`                                                             |
| `unresolved-definition` / `unresolved-preset` / `unresolved-family` | Registry `defaultLabel`                                                                           |
| `pending-reference`                                                 | `''`                                                                                              |
| Resolved sources                                                    | Trimmed `name`, else `defaultName`, else `Unnamed <itemNoun>`                                     |
| `override`                                                          | Trimmed `name`; detail `defaultName` via `resolveAuthoredOverrideDisplayName` in `@rpg/contracts` |

Override rows bind stored names in the dashboard through `resolveContentRowIdentity` → `resolveAuthoredOverrideDisplayName` when the author keeps a derived default while storing a different name. Do not call `resolvedDisplayName()` outside contracts package boundaries (ESLint `dashboardResolvedDisplayNameConstructorGuard`).

Ordinal fallbacks (`Trait N`, kind labels as stored names) are not used. Multiattack and reference selectors use the same `resolveMasterDetailRowTitle` path as the embedded editor.

Structured facing hosts (`facing` on `FormEmbeddedMasterDetailEditor`) require `rowTitle` plus optional list groups for section assignment. See [feature-authoring-architecture.md](../../../docs/feature-authoring-architecture.md).

## Unsaved

`Unsaved` means the row has not been persisted. It is not form dirtiness and not an unpublished draft. A saved homebrew draft stays `persisted`. A local subclass id (`draft-…`) is `new`. Editing, reordering, or selecting a row does not change persistence. Duplicating a row creates a new id, so the copy is `new` until save.

**Provenance is hidden in captions.** System and Homebrew never appear in list or detail captions. `Unsaved` is the only persistence token shown, and only when `persistence: 'new'`.

## Modified (subclass dirty)

Local subclass edits are tracked via `modifiedIds` — not caption segments. Removing `Modified` from captions does not change dirty guards, navigation protection, or merge-on-save.

## Baselines

`persistedIdentityRowIdsByPath` is every embedded id on the latest saved entity. `loadContentEditFormState` rebuilds it from the list-cache entity via `buildPersistedIdentityRowIdsByPath`. A successful save writes that entity into the list cache before the refetch. A failed save does not.

`embeddedSystemOriginRowIds` is frozen from the first load of a system entity in the session. Later saves must not add ids to it. A homebrew parent has no system-origin set.

Create mode has no saved entity, so every row is `new` and `homebrew` until an edit shell loads the created entity.

Reload limitation: a homebrew row saved onto a system creature in an earlier session is just another id on that entity. Entry citation provenance does not record System versus Homebrew, so a later visit classifies that row as system-origin. This change does not add a schema field for that distinction.

## Examples

Monster **custom** action (kind `custom`):

- Acquisition: Custom action / Write a name and description.
- Incomplete title: Unnamed Action
- Nav caption: `Custom · Unsaved`
- Detail caption: `Custom · Actions · Unsaved` (when four action groups are configured)

A new natural weapon renamed from Bite: list `Natural weapon · Unsaved`; detail `Bite · Natural weapon · Actions · Unsaved` when `sourceName` is the derived default.

Class feature at level 3: list eyebrow `Level 3`; list caption `Custom`; detail `Level 3 · Custom`.

Starting equipment package: list and detail both `3 items · 10 GP` (measure only).

Designated true form with sizes: list `True form · Huge or Large` — no `Base statistics`.

For a new row kind, add `resolve*CaptionFacts` beside the family row module, register dispatch in `resolveEmbeddedListDisplay`, and classify persistence through shared row meta. Keep persisted domain ids for saved-row metadata and use the live array instance id for pending delete confirmation. The [editor panel tests](../src/features/content/components/master-detail/__tests__/master-detail-editor-panel.test.tsx) exercise selected-row and confirmation interactions.
