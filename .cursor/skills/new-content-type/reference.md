# New Content Type — Reference

Companion to [SKILL.md](./SKILL.md). Checklist, manifest fields, drift map, and
template types. Policy prose stays in [`docs/content-types.md`](../../../docs/content-types.md).

---

## Full checklist

Use on **create**; use as an audit rubric on **audit**. Start with
`pnpm content-types:audit <key>`. Step detail, Zod patterns, and vocab rules →
[`docs/content-types.md`](../../../docs/content-types.md).

| Step | Layer     | Deliverable                                                                                                                                               |
| ---- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0    | Tooling   | Entry in `CONTENT_TYPE_INTEGRATION_MANIFEST`; add API/dashboard capability metadata with the implementing phase                                           |
| 1    | Contracts | `<type>.ts` schema, inputs, patch DTOs, tests, barrel export                                                                                              |
| 1b   | Contracts | `CONTENT_TYPE_TERMS` entry; vocab maps if closed sets                                                                                                     |
| 1c   | Contracts | `CONTENT_TYPE_CAPABILITIES` when duplication applies                                                                                                      |
| 1d   | Contracts | Media slice (`CONTENT_TYPE_MEDIA_DOMAIN`, `mediaBearingAuthoredContentBodySchema`, policies) **or** `CONTENT_TYPE_NON_MEDIA_FALLBACK_SUBJECT` + `content-display-fallback.test.ts` |
| 1e   | Contracts | `HOMEBREW_SUMMARY_CONTENT_TYPE_KEYS`, `CONTENT_ACCESS_CAPABILITIES` when sidebar/hub |
| 1f   | Dashboard | `CONTENT_TYPE_PRESENTATION` (source badge vs suppressed) in `content-type-presentation.ts` |
| 2    | Catalog   | Declare `catalog.bundledContent`; bundled types add seed JSON under `packages/catalog/src/<type>/data/srd-cc-5.2.1/`                                      |
| 3    | Catalog   | Bundled types only: `index.ts` loaders + `index.test.ts`; `package.json` export. No-bundle types omit the package.                                        |
| 4    | API       | Patch/homebrew Mongoose models when needed                                                                                                                |
| 5    | API       | `<type>.config.ts` — import `@rpg/catalog/<type>` only when `bundledContent: 'bundled'`                                                                 |
| 5a   | Overlay   | Bundled system only — see [§ System overlay](#system-overlay-bundled-types)                                                                              |
| 5b   | API       | `CONTENT_PROJECTORS` + `defineContentUsage` registration                                                                                                  |
| 6    | API       | One line in `content-types.ts`                                                                                                                            |
| 7    | API       | List route — automatic after step 6 (no controller change)                                                                                                |
| 8    | Dashboard | `api/<type>-api.ts` (or `createContentListApi` factory)                                                                                                   |
| 9    | Dashboard | `hooks/use-<type>.ts` query hook                                                                                                                          |
| 10   | Dashboard | `lib/<type>-overview-columns.tsx` + stories — **confirm columns/filters with user first** (see [SKILL § Overview table UX](./SKILL.md#overview-table-ux)) |
| 11   | Dashboard | `routes/<type>-overview.tsx`                                                                                                                              |
| 12   | Dashboard | `routes/<type>-detail.tsx` + `lib/<type>-display.ts` view model + stories                                                                                 |
| 13   | Dashboard | Sub-area `index.ts` — hooks only, not route screens                                                                                                       |
| 14   | Dashboard | Re-export hooks from `features/content/index.ts`                                                                                                          |
| 15   | Dashboard | `CONTENT_ROUTES` entry in `app/content-routes.ts`                                                                                                         |
| 16   | Dashboard | Lazy route exports in `app/lazy-routes.ts`                                                                                                                |
| 17   | Dashboard | Router tree in `app/router.tsx`                                                                                                                           |
| 18   | Dashboard | `VISIBLE_SIDEBAR_CONTENT` when `visibleInSidebar: true` (sync `HOMEBREW_SUMMARY_CONTENT_TYPE_KEYS`)                                                     |
| 18a  | Dashboard | `CAMPAIGN_SIDEBAR_CONTENT_SECTION` — Game Library vs World (`campaign-sidebar-content-section.ts`)                                                      |
| 18b  | Dashboard | `sidebar-nav-icons.ts` — `contentIdentityIcon` for the catalog role; extend `icon-registry-identity-ban.test.ts` if adding alias consumers                |
| 18c  | Dashboard | Global search: `globalSearchTargetSchema` + `resolve-global-search-href.ts`                                                                               |
| —    | Dashboard | Authorable types: API `routeKey` mapping in `content-form-navigation.ts` for post-create edit navigation                                                  |
| —    | Tests     | `content-form-test-registry.ts` import when form def exists                                                                                               |
| 10b  | Dashboard | `factories/<type>.ts` + `CONTENT_TEST_FACTORY_REGISTRY` entry (synthetic `makeX`; catalog via `pickX`)                                                    |
| —    | Gates     | All [layer drift tests](#drift-test-map) green                                                                                                            |
| —    | Contracts | A field that stores a catalog reference uses `collectCatalogReferenceIssues` with a host edge whose resolver defines the key (content id or slug). Do not add a local issue-code entry for these kinds. Registration is not mechanically guaranteed. |

---

## System overlay (bundled types)

Skip when `catalog.bundledContent: 'none'`. Policy → contracts
[`system-overlay/README.md`](../../../packages/contracts/src/rpg/content/lib/system-overlay/README.md).

| Step | Layer     | Deliverable |
| ---- | --------- | ----------- |
| O1   | Contracts | Policy participant id matches API `overlayParticipantId`; publish + draft trees compile |
| O2   | API       | `overlayParticipantId` on `read` config; append to `PATCH_READ_CONFIGS` in `patch-model-overlay-drift.test.ts` |
| O3   | API       | Reference validations pass `unresolvedOverlayTargetKeys` for overlay list failures |
| O4   | API       | Usage/delete indexes that index seed refs → `loadOverlayAwareCatalogRows` when applicable |
| O5   | Dashboard | `overlayParticipantId` + `normalizeOverlayBody` on form def; `OVERLAY_FORM_DEFS` in `overlay-form-registration.drift.test.ts` |
| O6   | Dashboard | Overview uses merged list payload (`useContentOverviewMergedData`) and shared availability helpers |

Subclasses: nested participant — wire under classes API/dashboard, not integration manifest.

---

## Overview columns and filters

Shared infra: `buildContentColumns`, `buildContentFilterSchema`,
`ContentOverviewBaseFilterState` (source, status, search). Type-specific work
is middle columns + optional `createEqualsFilter` rows.

**Agent rule:** if the user did not specify middle columns or filters, prompt
with recommendations before creating `*-overview-columns.tsx`. Do not invent
silently.

## Reference implementations

### Patterns by reference type

| Type                        | Middle columns                              | Type-specific filters                       |
| --------------------------- | ------------------------------------------- | ------------------------------------------- |
| `skill-proficiencies`       | Ability (uppercase label)                   | Ability equals                              |
| `feats`                     | Category, prerequisite summary, repeatable  | Category equals                             |
| `species`                   | Trait count, size, movement                 | None (base only)                            |
| `classes`                   | Hit die, primary ability, spellcasting flag | Varies — see `classes-overview-columns.tsx` |
| `spells`                    | Level, school, casting time, …              | School equals (vocabulary-aware)            |
| `equipment` (hub)           | Kind, cost                                  | Kind equals                                 |
| Equipment family sub-routes | Family-specific (e.g. damage, AC)           | Often none or one enum                      |

### Minimal default (when unsure)

Recommend **name-only** middle columns (empty `TYPE_MIDDLE_COLUMNS`) and **no
type-specific filters** unless the schema has an obvious closed enum the DM will
use to narrow the list. User can always add columns later.

### Implementation files

| Piece                 | Path                                                         |
| --------------------- | ------------------------------------------------------------ |
| Column/filter module  | `lib/<type>-overview-columns.tsx`                            |
| Co-located stories    | `lib/<type>-overview-columns.stories.tsx`                    |
| Overview route wiring | `routes/<type>-overview.tsx` imports columns + filter schema |

---

| Complexity                  | Template              | Key files                                                                                                                 |
| --------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Simple flat + VM            | `skill-proficiencies` | `skill-proficiency-display.ts`, single-page form                                                                          |
| Detail VM (flat)            | `feats`               | `feat-display.ts`, requirement editor submodule                                                                           |
| Tabs + master-detail        | `species`             | `species-form-def.ts`, heritage/trait sub-forms                                                                           |
| Full homebrew + custom read | `classes`             | `classes.config.ts`, `derive-classes-catalog`, subclass nested routes                                                     |
| Multi-variant union         | `equipment`           | Family routes, discriminated union — [equipment README](../../../apps/dashboard/src/features/content/equipment/README.md) |
| Resolution-heavy            | `spells`              | [spell-resolution skill](../spell-resolution/SKILL.md)                                                                    |
| Campaign-authored + media   | `locations`           | `location-form-fields.ts`, `ContentDetailLayout`, no form `preview`                                                      |
| Shared create projection    | `organizations`       | `organization-form-projection.ts` (form-lib exception), suppressed source presentation                                  |

Dashboard sub-areas live under `apps/dashboard/src/features/content/<folder>/`.
API configs under `apps/api/src/features/content/<type>/`. Catalog under
`packages/catalog/src/<type>/`.

---

## Integration manifest field reference

Source: [`content-type-integration-manifest.ts`](../../../tools/content-types/src/content-type-integration-manifest.ts)

```typescript
type ContentTypeIntegrationManifestEntry = {
  catalog:
    | { bundledContent: 'bundled'; packageName: string } // @rpg/catalog/<segment>
    | { bundledContent: 'none' }
  api?: { registrationPath: string } // present once registered in API runtime
  dashboard?: {
    folder: string // content feature subfolder
    routeSection?: string // CONTENT_ROUTES key (camelCase)
    formDefinitionPath?: string // repo-relative *-form-def.ts
    visibleInSidebar?: boolean // hub + campaign sidebar
  }
  capabilities: { required: boolean } // CONTENT_TYPE_CAPABILITIES entry
}
```

**Non-authoritative:** metadata only. Runtime registries (`content-types.ts`,
`contentFormRegistry`, `CONTENT_ROUTES`, etc.) own behavior.

**Nested resources** (subclasses) are **not** in this manifest.

Query helpers (for drift tests): `@rpg/content-types` exports
`contentTypeKeysWithFormDefinition`, `contentTypeKeysWithVisibleInSidebar`,
`contentTypeKeysWithRouteSection`, etc.

---

## Drift-test map

| Layer             | Location                                                             | Asserts                           |
| ----------------- | -------------------------------------------------------------------- | --------------------------------- |
| Tooling           | `tools/content-types/src/content-type-integration-manifest.test.ts`  | Manifest keys, paths, homebrew/API parity |
| Contracts         | `content-type-term-coverage.test.ts`, `content-display-fallback.test.ts`, `content-type-presentation.test.ts`, `content-access-capabilities.test.ts`, `resolve-content-media-domain.test.ts` | Keys, terms, media/fallback maps |
| Catalog           | `packages/catalog/src/content-type-integration-manifest.test.ts`     | Export subpaths                   |
| API               | `content-types.integration-manifest.test.ts`, `content-usage-registrations.test.ts`, `apply-content-keys.test.ts` | Registry ↔ manifest, usage surfaces |
| API overlay       | `patch-model-overlay-drift.test.ts`, `resolve-catalog-overlay-failures.integration.test.ts` (per-type cases as needed) | Participant wiring, list failure wire |
| Dashboard overlay | `overlay-form-registration.drift.test.ts` | Form def ↔ participant |
| Dashboard routes  | `content-routes.integration-manifest.test.ts`                        | `CONTENT_ROUTES` ↔ `routeSection` |
| Dashboard sidebar | `content-registry.test.ts`, `campaign-sidebar-content-section.test.ts`, `sidebar-nav-icons.test.ts` | Sidebar, section map, icons       |
| Dashboard forms   | `content-form-registry.test.ts`, `content-managed-media-form-schemas.test.ts`, `content-form-preview-coverage.test.ts` | Forms, media, preview ↔ tabs      |
| Dashboard test factories | `content-test-factory-registry.test.ts`                            | Registry ↔ `ContentTypeKey`       |
| Entity / copy     | `entity-surface-config.guard.test.ts`, content-type copy drift     | Picker/detail surfaces, catalog nouns |

Detail: [testing.md § Content test factories](../../../apps/dashboard/docs/testing.md#content-test-factories).

---

## Semantic registries (contracts)

| Registry          | Path                                                                  |
| ----------------- | --------------------------------------------------------------------- |
| Keys              | `packages/contracts/src/rpg/primitives/content/content-type-keys.ts`  |
| Terms             | `packages/contracts/src/rpg/primitives/content/content-type-terms.ts` |
| Capabilities      | `packages/contracts/src/rpg/content/lib/content-type-capabilities.ts` |
| Homebrew hub keys | `packages/contracts/src/rpg/content/lib/homebrew-summary.ts`          |
| Media opt-in      | `packages/contracts/src/rpg/primitives/media/resolve-content-media-domain.ts` |
| Source presentation | `apps/dashboard/src/features/content/lib/content-type-presentation.ts` |

---

## Link-out table (not inlined in skill)

| Topic                   | Where                                                                                                                                               |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Delete + blockers       | [`docs/content-types.md`](../../../docs/content-types.md) § Delete homebrew content                                                                 |
| Draft/publish intent    | [`docs/content-types.md`](../../../docs/content-types.md) § Content key mutability                                                                  |
| Duplication             | [`docs/content-types.md`](../../../docs/content-types.md) + [`apps/api/docs/content-duplication.md`](../../../apps/api/docs/content-duplication.md) |
| Requirement expressions | [`docs/content-types.md`](../../../docs/content-types.md) § Requirement expressions                                                                 |
| Content traits / grants | [`docs/content-types.md`](../../../docs/content-types.md) § Content traits                                                                          |
| Subclasses (nested)     | [`docs/content-types.md`](../../../docs/content-types.md) § Subclass ownership                                                                      |
| System overlay          | [`system-overlay/README.md`](../../../packages/contracts/src/rpg/content/lib/system-overlay/README.md), [`apps/api/src/features/content/README.md`](../../../apps/api/src/features/content/README.md) |
| Vocab audit             | [`docs/content-types.md`](../../../docs/content-types.md) § Audit CLI                                                                               |
| Equipment families      | [`equipment/README.md`](../../../apps/dashboard/src/features/content/equipment/README.md)                                                           |
| Spells / resolution     | [spell-resolution skill](../spell-resolution/SKILL.md)                                                                                              |

---

## Known gaps (honest)

| Gap                                             | Status                                      |
| ----------------------------------------------- | ------------------------------------------- |
| Nested resource manifest                        | Deferred — subclasses documented separately |
| Campaign availability server persistence        | Deferred                                    |
| `monsters` dashboard scaffold                 | Not a `ContentTypeKey` — folder only        |
| Scaffold CLI                                    | Future — reads integration manifest         |

---

## Naming quick reference

| Concept              | Convention       | Example                 |
| -------------------- | ---------------- | ----------------------- |
| Dashboard/API folder | content type key | `skill-proficiencies/`  |
| URL segment          | kebab plural     | `/skill-proficiencies`  |
| API registry key     | kebab plural     | `'skill-proficiencies'` |
| JSON response key    | camelCase plural | `skillProficiencies`    |
| `CONTENT_ROUTES` key | camelCase        | `skillProficiencies`    |
| Contract type        | PascalCase       | `SkillProficiency`      |
