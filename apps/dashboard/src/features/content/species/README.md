# content / species

Playable species / ancestries. Part of the [`content`](../README.md) feature;
see [feature-structure.md](../../../../docs/feature-structure.md) for layout.

Create/edit forms use [`TabbedForm`](../../../../../packages/ui/docs/forms.md) with tabs: **Basics**, **Traits**, and **Heritage**.

The **Traits** tab is a master-detail editor over the species's embedded `traits` array, built on the shared content master-detail abstraction (see [`content` README](../README.md#master-detail-abstraction)): a selectable list on the left, the selected trait's form on the right. New traits are authored (`kind: custom` in hidden form state, with acquisition for `kind: grant`, `kind: template`, and `kind: save`). **`kind: 'save'`** uses the shared saving-throw composer (`trait-save-authoring-fields`) and stores `resolution` on the trait; heritage options cannot use save traits. Existing SRD grant traits (for example Darkvision) keep a derived editor that explains generated display and offers an override, without a kind selector or Custom/Grant list eyebrow. It binds to the parent form via `useFieldArray`, so global save and validation are unchanged from the previous inline array. Campaign availability is body `available?` only (dialog via `access={{ kind: 'availability', fieldName: 'available' }}`); traits inherit species player visibility at runtime.

The **Heritage** tab edits an optional singular `heritage` object: scalar **name** (with a hint for lineage/ancestry wording) and **description** at the top, then a master-detail list over `heritage.options` (authored custom trait rows; the form contract does not allow grant options). An empty state offers **Set up heritage**; once present, options use **Add option**. No list eyebrows on options. Each heritage option carries body-embedded `campaignAccess` (full player-access dialog via the body-bound adapter — not overlay PATCH). The authoring rail filters on **local** option access; species overlay narrowing surfaces as inherited restriction copy and in runtime effective access.

Delete-locking is **derived** because species traits and heritage have no per-row `source` in the contract: when editing a species whose `source` is `system`, its already-saved heritage block and saved options are protected (no remove control, **System** badge) while newly added options stay deletable; homebrew species allow removing the heritage group (overflow on the name/description container) and any option. Heritage group removal preflights `GET …/species/:entityId/heritage-removal-availability` and blocks when campaign characters reference any saved heritage option; blocked deletes reuse `ContentDeletionBlockedDialog`. Removable option rows confirm via the shared `MasterDetailDeleteDialog`. This mirrors the classes **Features** tab policy.

## Key files

| Area                                | Path                                                                                                                                    |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Form def                            | `lib/species-form-def.ts`                                                                                                               |
| Form fields / values                | `lib/species-form-fields.ts`, `species-form-values.ts`                                                                                  |
| Trait row fields / values / labels  | `lib/species-trait-form-fields.ts`, `species-trait-form-values.ts`, `species-trait-form-labels.ts`                                      |
| Heritage fields / values / labels   | `lib/species-heritage-form-fields.ts`, `species-heritage-form-values.ts`, `species-heritage-form-labels.ts`                             |
| Rules tab fields / values / labels  | `lib/species-rules-form-fields.ts`, `species-rules-form-values.ts`, `species-rules-form-labels.ts`                                      |
| Creature type field options         | `lib/creature-type-field-options.ts`                                                                                                    |
| Display registry (detail + builder) | `lib/species-display.ts` — labels and view models for detail route, builder sheet, and overview filter                                  |
| Shared master-detail lock helper    | [`content/lib/master-detail/embedded/is-embedded-row-system-locked.ts`](../lib/master-detail/embedded/is-embedded-row-system-locked.ts) |
| Traits tab (master-detail)          | `components/species-traits-tab.tsx`                                                                                                     |
| Heritage tab (master-detail)        | `components/species-heritage-tab.tsx`                                                                                                   |
| Heritage removal flow               | `hooks/use-heritage-removal-flow.tsx`, `api/species-api.ts` (`fetchSpeciesHeritageRemovalAvailability`)                                 |

## Related docs

- [form-lib-conventions.md](../../../../docs/form-lib-conventions.md) — form module splits and inventory
