# character (dashboard feature)

Player character roster and sheets. The list route is user-scoped (not under
`:campaignId`); campaign association lives on the character record, not in the
URL.

Folder layout and the feature-boundary rule are documented in
[feature-conventions](../../../docs/feature-conventions.md).

## Key files

| Area                 | Path                                                                                                                                                                                                 |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| List route           | `routes/characters-overview.tsx`                                                                                                                                                                     |
| Create route         | `routes/character-create.tsx` (concentration mode)                                                                                                                                                   |
| Detail route         | `routes/character-detail.tsx`                                                                                                                                                                        |
| Detail content       | `components/detail/character-detail-content.tsx`                                                                                                                                                     |
| Detail lib           | `lib/detail/` — sheet catalog cards, tab filters, route error copy                                                                                                                                   |
| API clients          | `api/character-client.ts`, `api/ruleset-content-client.ts`                                                                                                                                           |
| Build context        | `hooks/use-build-context.ts`                                                                                                                                                                         |
| Character queries    | `hooks/use-character.ts`, `hooks/use-characters.ts`                                                                                                                                                  |
| Create mutation      | `hooks/use-create-character.ts`                                                                                                                                                                      |
| Draft store          | `store/character-builder-store.ts`                                                                                                                                                                   |
| Draft merge/touch    | `lib/draft/`                                                                                                                                                                                         |
| Builder shell        | `lib/builder/` — navigation, validation UX, finalize                                                                                                                                                 |
| Builder preview      | `lib/builder-preview/` — review/right-panel projection                                                                                                                                               |
| Step view models     | `lib/equipment/`, `lib/spells/`, `lib/proficiencies/`                                                                                                                                                |
| Selection row status | `lib/selection-row-status/` — status/guidance entries, context policy, renderer ([picker chrome](../../../docs/character-builder-picker-chrome.md#selection-row-status-guidance-and-context-policy)) |
| Choice-set wiring    | `lib/choice-sets/`                                                                                                                                                                                   |
| Character display    | `lib/display/` — list/detail view models                                                                                                                                                             |
| Step hooks           | `hooks/use-equipment-step.ts`, `hooks/use-proficiencies-step.ts`                                                                                                                                     |
| Builder shells       | `components/builder/shell/character-builder-page-shell.tsx`, `components/builder/shell/character-builder-shell.tsx`                                                                                  |

## `components/detail/` layout

Read-only character sheet UI shared by PC and NPC detail routes. Route entry
points stay at the folder root; subfolders group stable sub-surfaces. Non-UI
catalog/filter logic lives in `lib/detail/`; view models in `lib/display/`.

| Subfolder      | Responsibility                                                        |
| -------------- | --------------------------------------------------------------------- |
| _(root)_       | `character-detail-content`, `character-sheet-detail-shell`            |
| `sheet/`       | Upper sheet layout — header, ability/stat/combat rows, stat tile, CVA |
| `tabs/`        | Lower tab region — spells/equipment catalog tabs, narrative           |
| `status/`      | Route-injected status chrome (`statusSummary` slot)                   |
| `connections/` | Campaign relationship sheet — add/edit modals, grouped list, pickers  |
| `memberships/` | `CharacterIdentityConnectionsSupplement` wrapper for sheet header     |

Builder `equipment/`, `spells/`, and `connections/` folders are separate
lifecycles — detail tabs and membership composition stay here.

## `components/equipment/` layout

Reusable equipment domain capabilities — catalog drawer, step inventory,
acquisition panel, and starting package. Builder-only package-switch modal lives
under `components/builder/steps/equipment/package-switch/`. Shared catalog chrome
lives in `components/picker/` (not here).

| Subfolder                                                   | Responsibility                                                                                       |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| _(root)_                                                    | `equipment-quantity-stepper` — purchase quantity control shared by inventory rows and picker headers |
| `picker/drawer/`                                            | Equipment picker shell, types, fixtures, `useEquipmentPickerController`                              |
| `picker/browse/`                                            | Filters, budget header, catalog result rows                                                          |
| `picker/details/`                                           | Item detail panel, character preview, read-only ownership ledger                                     |
| `picker/status/`                                            | Status-line chrome (unaffordable amounts tooltip); row status comes from `lib/selection-row-status/` |
| `picker/map-equipment-compact-summary-to-metadata-lines.ts` | Equipment metadata mapper                                                                            |
| `inventory/`                                                | Step inventory — `summary/`, `row/`, `column/`, `purchased/`, `added/`, `manage/`                    |
| `acquisition/`                                              | Step acquisition panel, guidance, commit labels, `useEquipmentAcquisitionCommitConfirmation`         |
| `starting-package/`                                         | Starting-equipment option cards, package card, toolbar                                               |
| `package-switch/`                                           | **Temporary stub** — conversion editor only (starting-package follow-up)                             |

Inventory layout VM: `lib/equipment/equipment-inventory-summary.lib.ts`. Package-switch
resolution state: `lib/equipment/inventory/equipment-package-switch-resolution.lib.ts` (pure logic,
no presentation). Shared inventory CVA: `inventory/equipment-inventory.variants.ts`.

## `components/proficiencies/` and `components/spells/` layout

Thin domain folders — `picker/` only. Builder step composition (sections, rows,
spell choice/summary cards) lives under `components/builder/steps/proficiencies/` and
`components/builder/steps/spells/`.

| Subfolder / file                                                                  | Responsibility                                  |
| --------------------------------------------------------------------------------- | ----------------------------------------------- |
| `spells/picker/spell-picker-drawer.*`                                             | Spell catalog drawer shell                      |
| `spells/picker/use-spell-picker-controller.ts`                                    | Mode buckets, filter persist, derived lists     |
| `spells/picker/spell-picker-browse-mode.lib.ts`                                   | Per-mode browse bucket helpers                  |
| `spells/picker/spell-picker-selection-summary.tsx`                                | Spell-only selection count chrome               |
| `spells/picker/map-spell-picker-compact-summary-to-metadata-lines.ts`             | Spell picker metadata mapper (one curated line) |
| `proficiencies/picker/proficiency-picker-drawer.*`                                | Proficiency catalog drawer shell                |
| `proficiencies/picker/map-skill-proficiency-compact-summary-to-metadata-lines.ts` | Skill metadata mapper                           |

## Connections (builder + sheet)

Campaign character relationships are authored through the builder Connections
step and the compact Connections section on character detail. Both surfaces share
`lib/relationship/` catalogs, pickers, row view-models, and edge API sync.

| Area               | Path                                                                           |
| ------------------ | ------------------------------------------------------------------------------ |
| Builder step       | `components/builder/steps/connections/`                                        |
| Sheet Connections  | `components/detail/connections/`                                               |
| Shared pickers     | `components/connections/picker/`                                               |
| Relationship lib   | `lib/relationship/` — section/role catalogs, projection rows, mutations        |
| API client + hooks | `api/character-relationship-client.ts`, `hooks/use-character-relationships.ts` |

The Connections builder step is available only for authorized campaign NPC
authoring (`canWriteCharacterRelationships`). Standalone PC creation and campaign
PC onboarding omit the step and reject relationship edge payloads at finalize.

## `components/connections/` layout

Reusable relationship picker drawers shared by builder and sheet flows.

| Subfolder / file                            | Responsibility                  |
| ------------------------------------------- | ------------------------------- |
| `picker/character-picker-drawer.*`          | Campaign character search       |
| `picker/organization-picker-drawer.*`       | Organization membership picker  |
| `picker/location-relationship-add-drawer.*` | Place/property location picker  |
| `picker/person-relationship-add-drawer.*`   | Person relationship guided flow |

Membership title semantics (sentinel constant, radio mappers) live in
`lib/organization-membership/organization-membership-title.lib.ts`.

## `components/builder/` layout

Builder **component subsystem** — tiers, import rules, and enforcement:
[`components/builder/README.md`](components/builder/README.md). Reusable domain UI
(`choice-sets/`, `selection-remove-action`, `option-card-image`, …) lives in sibling
`components/` folders, not under `builder/`.

> If a component exists because `CharacterBuilder` exists, it belongs under
> `components/builder/`. If a component is reusable outside the builder, keep it
> under its domain folder. Builder steps may import domain UI; domain UI must not
> depend on builder step implementation.

| Subfolder / path | Responsibility                                                                   |
| ---------------- | -------------------------------------------------------------------------------- |
| `index.ts`       | Subsystem-public barrel — PageShell + Shell only                                 |
| `shell/`         | Page + controller shells, `internal/` form column + step router, chrome, preview |
| `fields/`        | Dependent choice section (`species` step)                                        |
| `steps/`         | One folder per canonical step; shared chrome in `steps/shared/`                  |
| _(root)_         | `builder-form-continue-registration` — subsystem-internal continue bridge        |

Each builder step owns a folder (`identity/`, `species/`, `class/`, `abilities/`,
`proficiencies/`, `equipment/`, `spells/`, `connections/`, `review/`). Step-specific
composition (proficiency sections/rows, spell choice/summary cards, equipment
package-switch modal) lives in the step folder — not under domain `components/`.
Shared step wrappers (`builder-step-frame`, `builder-step-readiness-panel`) live in
`steps/shared/`. Subdivide within a step only for stable sub-responsibilities (e.g.
`abilities/assignment/`, `abilities/recommendation/`, `equipment/package-switch/`).

Step orchestration hooks stay in `hooks/` (`use-*-step.ts`); view models
stay in `lib/builder/`, `lib/steps/`, and per-concern `lib/<step>/`.

### Builder anatomy (three columns)

`CharacterBuilderPageShell` owns `ViewportWorkspace` + `PageShell` exactly once.
Route hosts (`character-create`, `npc-create`, onboarding panel) must not wrap another
width/workspace shell.

| Column        | Component                     | Notes                                                             |
| ------------- | ----------------------------- | ----------------------------------------------------------------- |
| Left          | `CharacterBuilderStepRail`    | Flat step list; `StatusIcon` markers shared with preview sections |
| Middle        | `CharacterBuilderFormColumn`  | `FormStickyScrollBody` + docked `FormActionsBar` footer           |
| Right (`xl+`) | `CharacterBuilderPreviewRail` | `PreviewRail` fill; accordions live here only                     |

Below `xl`, the persistent rail hides; `CharacterBuilderPreviewSheet` exposes a compact
**Preview** trigger in the form column. Builder starting-equipment option cards use
generated package summaries from `@rpg/contracts` and ignore authored option
`description` for now (description remains on the class authoring form).

**Primary step → preview section open mapping** (first match wins for navigation):

| Wizard step               | Preview section                                          |
| ------------------------- | -------------------------------------------------------- |
| `identity`, `connections` | `narrative`                                              |
| `species`, `class`        | `combat`                                                 |
| `abilities`               | `abilities`                                              |
| `proficiencies`           | `proficiencies`                                          |
| `equipment`               | `equipment`                                              |
| `spells`                  | `spells`                                                 |
| `review`                  | Last incomplete section, or the last manual/open section |

Manual accordion expand in the preview rail persists until `currentStepId` changes.

**Step rail icon mapping** (`StepStatus` → `StatusIcon`):

| Step status      | Icon variant     |
| ---------------- | ---------------- |
| `complete`       | `ready`          |
| `error`          | `needsAttention` |
| `locked`         | `off`            |
| `idle`, `active` | `incomplete`     |

Active step row chrome (`bg-row-selected` + left bar) stays on the rail row — not a
unique icon variant.

**Footer submit seam:** docked Continue calls `runBuilderFormContinueHandler(currentStepId)`
so mounted step forms (`Identity`, `Abilities`, …) run `form.trigger()` via
`BuilderFormContinueRegistration`. Steps without a registered handler fall back to
`attemptStepAdvance()`. Create uses `handleCreateCharacter` — not the continue registry.

**Preview rail footer status** (first match wins):

1. `canCreateCharacter` → success “Ready to create”
2. Visible validation after failed Continue/Create → warning “Needs attention”
3. Otherwise → default “Builder incomplete” (not warning)

Projection SSOT: `lib/builder-preview/builder-preview-projection.lib.ts` feeds both the
desktop rail and compact sheet (`CharacterBuilderPreviewRailView`).

## `npc/` sub-feature

Campaign-scoped NPC roster, Quick NPC nested create, bulk roster status, and thin
routes that delegate full builder/detail to parent `character/` surfaces.

| Area                  | Path                                                          |
| --------------------- | ------------------------------------------------------------- |
| Overview route        | `npc/routes/npcs-overview.tsx`                                |
| Detail route          | `npc/routes/npc-detail.tsx` (reuses `CharacterDetailContent`) |
| Create route          | `npc/routes/npc-create.tsx` (reuses `CharacterBuilderShell`)  |
| Quick NPC modal       | `npc/components/quick-npc/`                                   |
| Quick NPC lib         | `npc/lib/quick-npc/`                                          |
| Bulk roster status    | `npc/lib/bulk/`                                               |
| Overview table config | `npc/lib/npc-overview-*`, `npcs-overview-columns.tsx`         |
| Imperative NPC fetch  | `npc/lib/fetch-campaign-npcs.lib.ts`                          |

### Cross-feature barrel exports

Other features import NPC capabilities through `@/features/character` only — not
`npc/` internals.

| Export                         | Use                                                              |
| ------------------------------ | ---------------------------------------------------------------- |
| `fetchCampaignNpcs`            | Imperative campaign NPC list with canonical query/cache behavior |
| `invalidateCampaignNpcQueries` | Invalidate NPC list cache after nested create                    |
| `useNpcs`, `npcsQueryKey`      | React query hook for campaign NPC list                           |
| Quick NPC modal exports        | Nested create from relationship pickers                          |

`npc/api/` (`listNpcs`, `getNpc`, …) and single-NPC query keys remain internal
until an external consumer requires them.

**Follow-up:** audit cross-feature imperative catalog fetching for locations and
organizations (`listLocations`, `listOrganizations` deep imports in relationship
picker) and establish matching capability exports where production consumers exist.

## Routes

| Path                       | Screen                                                     |
| -------------------------- | ---------------------------------------------------------- |
| `/characters`              | My characters list                                         |
| `/characters/new`          | Character builder (concentration mode, outside `AppShell`) |
| `/characters/:characterId` | Character detail                                           |

## `store/`

Zustand draft state plus sessionStorage hydration boundary. The store module
(`store/character-builder-store.ts`) owns persistence keys, merge-on-restore, and
the in-memory draft snapshot; React wiring lives in `hooks/use-character-builder-store.ts`.

## `lib/` layout

Root policy: `lib/` may contain a small number of cross-cutting Character seams
that do not yet form a material subdomain. Stable multi-file concerns belong in
subdirectories.

| Root file                                                 | Role                                                      |
| --------------------------------------------------------- | --------------------------------------------------------- |
| `characters-overview-copy.ts`                             | Standalone list section labels and empty-state copy       |
| `campaign-roster-presentation.ts`                         | Roster status badge presentation (list card, NPC columns) |
| `invalidate-character-organization-membership-queries.ts` | Org membership query invalidation                         |

| Subfolder                  | Ownership                                                                                  |
| -------------------------- | ------------------------------------------------------------------------------------------ |
| `builder/`                 | Shell chrome, step navigation, rail, validation UX — see `character-builder-navigation.ts` |
| `builder-preview/`         | Builder/review projection (not sheet display)                                              |
| `campaign-context/`        | Campaign build-context availability                                                        |
| `choice-sets/`             | Choice-set field wiring and selection helpers                                              |
| `detail/`                  | Sheet catalog, tab filters, route error copy                                               |
| `display/`                 | List/detail character display view models                                                  |
| `draft/`                   | Draft merge, touch, and non-empty detection                                                |
| `equipment/`               | Equipment step view models and package-switch resolution                                   |
| `fixtures/`                | Story/test fixtures and builder context seeds                                              |
| `navigation/`              | Standalone sheet redirect helpers (not builder step rail)                                  |
| `proficiencies/`           | Proficiencies step view models                                                             |
| `organization-membership/` | Title sentinel + radio mapping for org membership connections                              |
| `relationship/`            | Connections catalogs, edge sync, sheet save, projection row presentation                   |
| `spells/`                  | Spells step view models                                                                    |
| `steps/`                   | Identity and abilities builder form modules                                                |

Future folder triggers (not implemented until 3+ cohesive modules exist):

- Roster/list copy modules → `overview/` or `roster/`

Co-located `components/**/*.lib.ts` modules stay beside their UI when they are
drawer/inventory view models or picker chrome — see
[feature-structure.md § Character builder co-location](../../docs/feature-structure.md#character-builder-co-located-lib-modules).

Shared TanStack Query slice helpers for route shells live in
[`@/lib/query/query-state.lib`](../../lib/query/query-state.lib.ts), not under
this feature.

## Related docs

- [character-builder.md](../../docs/character-builder.md) — dashboard builder integration (readiness, rail)
- [feature-structure.md](../../docs/feature-structure.md)
- [routing.md](../../../../docs/routing.md)
