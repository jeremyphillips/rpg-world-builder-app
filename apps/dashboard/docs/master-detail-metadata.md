# Master-detail metadata

List rows and detail headers share one resolved object. Domain editors supply classification. They do not assemble the caption.

## Slot semantics (locked)

Each property is a **domain fact** or **derived presentation token**, never a consumer-built full caption.

| Property                     | Semantic purpose                                                                                                                                | Who sets                                                | List                         | Detail                                        |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ---------------------------- | --------------------------------------------- |
| `kindLabel`                  | Domain kind classification (`Custom`, `Natural weapon`, `ASI`, …)                                                                               | Domain `resolveListMeta` via vocab getters              | Yes                          | Yes                                           |
| `eyebrow`                    | Leading **placement/progression** label only (e.g. `Level N`). Not package stats, not dirty cues.                                               | Domain                                                  | Own line above title         | Caption segment                               |
| `summary`                    | Optional **secondary domain fact** that is not a kind (package compact stats, form size list). **Appends after `kindLabel`**; never replaces it | Domain                                                  | Yes                          | Yes                                           |
| `sectionLabel`               | Action (or analogous) **section** when the editor is multi-section                                                                              | Architecture from list `groups`, not free consumer copy | **Never**                    | **Only if** the panel renders multiple groups |
| `provenance` / `persistence` | Resolver facts                                                                                                                                  | Shared row meta                                         | Persistence → `Unsaved` only | Same                                          |

`mapListItem` cannot set provenance or persistence.

### `sourceName` (detail-only, not on `MasterDetailItemMeta`)

Prior derived/default name while an **override** is stored. Passed into `joinMasterDetailCaption` at render time. Set only when `identity.source === 'override'`, `identityStatus.status === 'resolved'`, and the string is the resolved `defaultName`. Must **not** surface unresolved labels, pending empty defaults, System, Homebrew, or Unsaved. Unresolved/pending belong to identity status / validation chrome, not caption provenance.

### Precomposed fragments

Consumers may format **one** atomic domain fact (e.g. `joinInlineMetadata(['3 items', '10 gp'])` as the package `summary` value). They must not assemble kind + section + unsaved. The joiner owns separators and ordering.

Structured facing hosts (`facing` on `FormEmbeddedMasterDetailEditor`) require `rowTitle` plus
optional `resolveListMeta` for eyebrows and kind labels. Row display titles come from
`resolveMasterDetailRowTitle`, migrating to `projectContentRowDisplayTitle` in `@rpg/contracts`.
See [feature-authoring-architecture.md](../../../docs/feature-authoring-architecture.md).

## Unsaved

`Unsaved` means the row has not been persisted. It is not form dirtiness and not an unpublished draft. A saved homebrew draft stays `persisted`. A local subclass id (`draft-…`) is `new`. Editing, reordering, or selecting a row does not change persistence. Duplicating a row creates a new id, so the copy is `new` until save.

**Provenance is hidden in captions.** System and Homebrew never appear in list or detail captions. `Unsaved` is the only persistence token shown, and only when `persistence: 'new'`.

## Baselines

`persistedIdentityRowIdsByPath` is every embedded id on the latest saved entity. `loadContentEditFormState` rebuilds it from the list-cache entity via `buildPersistedIdentityRowIdsByPath`. A successful save writes that entity into the list cache before the refetch. A failed save does not.

`embeddedSystemOriginRowIds` is frozen from the first load of a system entity in the session. Later saves must not add ids to it. A homebrew parent has no system-origin set.

Create mode has no saved entity, so every row is `new` and `homebrew` until an edit shell loads the created entity.

Reload limitation: a homebrew row saved onto a system creature in an earlier session is just another id on that entity. Entry citation provenance does not record System versus Homebrew, so a later visit classifies that row as system-origin. This change does not add a schema field for that distinction.

## Captions

`joinMasterDetailCaption` chooses what to show. Omitting a fact does not change it. Separators are omitted for empty parts. Typography stays the caption style. Badges are not used.

### Join order (target contract — summary-0 implements behavior)

- **List caption:** `kindLabel`, `summary?`, `Unsaved?`
- **Detail caption:** `sourceName?`, `eyebrow?`, `kindLabel?`, `summary?`, `sectionLabel?`, `Unsaved?`

When `summary` is present it follows `kindLabel` on **both** surfaces; list does not substitute `summary` for kind. Omit empty segments and omit the caption region when no segments remain.

Current implementation may still differ until summary-0 lands; this document is the locked contract.

### Examples

A new Bite is `Natural weapon · Unsaved` in the list and `Natural weapon · Actions · Unsaved` in the detail (when multi-section). After it is renamed, the detail can lead with the derived name: `Bite · Natural weapon · Actions · Unsaved`. Monster **custom** actions (schema kind `special` until terminology-0): acquisition **Custom action**; incomplete title **Unnamed Action**; nav caption `Custom · Unsaved`; detail `Custom · Actions · Unsaved`.

For a new row kind, supply its title policy and classify the row with
`resolveListMeta`. Keep persisted domain ids for saved-row metadata and use the live
array instance id for pending delete confirmation. The
[editor panel tests](../src/features/content/components/master-detail/__tests__/master-detail-editor-panel.test.tsx)
exercise the selected-row and confirmation interactions.
