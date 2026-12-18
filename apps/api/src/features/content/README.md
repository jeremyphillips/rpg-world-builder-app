# content (API feature)

Owns the system content catalog and serves each campaign its **resolved**
catalog. Content shapes are defined contracts-first in `@rpg/contracts`; this
feature owns persistence and serving. `classes` is the first content type;
`spells`, `monsters`, `species`, and `equipment` plug into the same kernel.

## Ownership model

- **System content** ships from `@rpg/catalog` (versioned seed JSON validated at
  module load). It is read-only and never mutated. Ids are deterministic
  (`"<rulesetId>:<slug>"`).
- **Homebrew** content is campaign-owned and stored in Mongo
  (`catalogLayer: 'homebrew'`, `campaignId` set, Mongo-generated id).
- **Overlay patches** are per-campaign partial edits to a system record
  (`ClassPatchModel`), keyed by the base record's `targetId`. The system seed is
  never edited in place.

Integration wiring for each top-level type is indexed in
[`tools/content-types`](../../../../tools/content-types/README.md)
(`CONTENT_TYPE_INTEGRATION_MANIFEST`). Nested resources such as subclasses are
outside that manifest.

A campaign pins a `rulesetId` (see the campaign contract/model); it determines
which seed version is loaded and which content homebrew/patches validate against.

## Subclasses (nested under classes)

Subclasses are **not** a top-level entry in `content-types.ts`. They live under
`subclasses/` and are nested under a parent class id.

| Layer               | Source                       | API today                                                     |
| ------------------- | ---------------------------- | ------------------------------------------------------------- |
| **System**          | `@rpg/catalog/classes` seed  | `GET …/content/classes/:classId/subclasses` (catalog read)    |
| **Homebrew**        | `HomebrewSubclassModel`      | `POST/PATCH/DELETE …/classes/:classId/subclasses/:subclassId` |
| **Overlay patch**   | `SubclassPatchModel`         | Partial edits on system ids via nested PATCH                  |
| **Campaign access** | `ContentCampaignAccessModel` | `GET/PATCH …/subclasses/:subclassId/campaign-access`          |

See [`subclasses/README.md`](subclasses/README.md) and
[`docs/content-types.md`](../../../../../docs/content-types.md) § Subclass ownership.
Nested subclasses are **not** entries in `CONTENT_TYPE_INTEGRATION_MANIFEST`.

## Resolve / merge algorithm

`GET /api/campaigns/:campaignId/content/:contentType` returns the resolved catalog
for list consumers. `resolveCatalogForCampaign` returns **resolved records only**.
Authoring list handlers use `resolveContentListForCampaign` (classes go through
`resolveClassesListForCampaign`) and include `overlayFailures` when a system
overlay cannot be applied. `GET …/content/classes` is a bespoke handler because
it attaches resolved-only subclass summaries and, when viewer-filtered subclass
overlays fail, a per-parent `unresolvedSubclassOverlayCount` on the class row (not
mixed into `overlayFailures` or subclass summary ids). It still serializes class-level
`overlayFailures` for broken class overlays. List handlers filter failures via
`filterOverlayFailuresForListViewer`, which attaches `campaignAccess` and runs
`applyCatalogListFilter` (see `catalogListModeIncludesOverlayFailures` — play mode
omits failures). Discovery and reference scopes share the same visibility rules as
resolved rows (managers still see failures when `campaignAccess.available` is
false; players never receive failure metadata for `dm_only` or ungranted
`specific_players` content). Play-scoped list requests omit `overlayFailures` entirely
(`catalogListModeIncludesOverlayFailures`). `GET …/content/classes/:classId/subclasses`
includes only overlay failures whose seed row belongs to that parent class.

**Dashboard vs API visibility:** List handlers are the authority for who receives
`overlayFailures` and with what campaign-access semantics. The dashboard may merge those
failures into synthetic overview rows using presentation-only `dm_only` metadata so manager
catalog tables can style and filter unresolved rows without re-running authorization. That
synthetic access must not be treated as a parallel grant or deny signal; non-dashboard
consumers rely on API-filtered list payloads only.
Spell `classIds` and species multiclass / level-cap class references are **slugs**.
Monster classification `classIds` are content ids. Slug is the catalog identity
key for those references and is not reconstructed from a failed overlay body.

Per content type the kernel:

1. Load the campaign and its `rulesetId`.
2. `loadSystem(rulesetId)` — the seed records.
3. `loadPatches(campaignId)` and `loadHomebrew(campaignId, rulesetId)` from Mongo.
4. `resolveCatalog(system, patches, homebrew)` (in `lib/resolve-catalog.ts`):
   - system rows: parse stored overlay once, `applyStoredOverlay` (contracts kernel),
   - malformed overlays become `overlayFailures` (omitted from `items` / `records`),
   - healthy system rows attach `seedRowIdsByPath`, optional `overlayVersion`, and
     non-empty `overlayReadDiagnostics`,
   - append homebrew records.

`content-types.ts` list resolution never uses a records-only override without
`resolveListForCampaign`; custom pairs must supply both (`CampaignResolverOverrides`).

Writes to a target listed in `overlayFailures` return **409** with the failure
`code` / `message` (not 404). Spell, monster, and subclass write hooks receive
`overlayFailureIds` on `resolveCatalogForCampaignWithOverlayContext` (paired with
`catalogOverlayFailureSlugs` for slug-keyed spell/species class refs). Reference
validation uses identity-agnostic `unresolvedOverlayTargetKeys` on
`collectCatalogReferenceIssues` / `collectSpellReferenceIssues`. Spell write hooks
also receive `overlayFailureIds` so unresolved overlay targets are distinct from
unknown ids.
See [`packages/contracts/src/rpg/content/lib/system-overlay/README.md`](../../../../packages/contracts/src/rpg/content/lib/system-overlay/README.md) for the change model, version token, filter predicate, and **Plan B consumable contracts**.

## Viewer-scoped read projection

`projectContentReadModel` (`lib/project-content-read-model.ts`) is applied on **list** routes (`listContent`, `listClasses`, `listSubclasses`), `overlayFailures`, system **PATCH**, and overlay **DELETE** responses via `lib/apply-content-list-read-projection.ts`.

| Viewer                            | System rows                                                                     | Homebrew                                            |
| --------------------------------- | ------------------------------------------------------------------------------- | --------------------------------------------------- |
| **Manager** (`isCampaignManager`) | `overlayVersion`, `seedRowIdsByPath`, `overlayReadDiagnostics`, `customization` | Effective catalog fields only (no overlay metadata) |
| **Other campaign roles**          | Overlay metadata and `customization` stripped                                   | Same                                                |

`customization` summaries are built only for managers and only when a patch exists (`lib/build-content-customization-summaries.ts` uses `resolveSystemOverlayChangeSummary` from contracts). Unpatched system rows get a cheap `unmodified` / `storedPatch: 'none'` shape. Failed overlays in `overlayFailures` get `customization.state: 'unresolved'` so managers can still reset.

Records-only resolvers (`resolveCatalogForCampaign`, character build catalog, search, hub) do not compute customization; they use the same stripping path when returning overlay-aware rows.

**Response parity:** system PATCH and overlay DELETE return the same projected **list-row** shape as list handlers (including `campaignAccess`), so dashboard cache replacement stays consistent.

**List filtering (Plan B):** `matchesContentCustomizationFilter` from `@rpg/contracts` — applied in the dashboard on the full list after visibility and other filters, then count → paginate (no list query parameter).

## Customization transparency routes

Mounted under `/api/campaigns/:campaignId/content`. All routes below require auth and **`CAMPAIGN_MANAGE_ROLES`** (`owner`, `co-owner`) — players receive **403**.

| Method | Path                                                                  | Response                                                                                                            |
| ------ | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| GET    | `/:contentType/:entityId/customization`                               | `{ entityId, summary, changes, diagnostics }` or unresolved `{ summary, failure }` (no `changes`)                   |
| GET    | `/classes/:classId/subclasses/:subclassId/customization`              | Same for nested subclasses                                                                                          |
| GET    | `/:contentType/:entityId/overlay/reset-availability`                  | `ContentOverlayResetAvailability` (advisory blockers)                                                               |
| GET    | `/classes/:classId/subclasses/:subclassId/overlay/reset-availability` | Same                                                                                                                |
| DELETE | `/:contentType/:entityId/overlay`                                     | Body `{ expectedOverlayVersion }` — projected entity under the type's `responseKey`; optional `postResetReferences` |
| DELETE | `/classes/:classId/subclasses/:subclassId/overlay`                    | Same                                                                                                                |

Homebrew and non-overlay participants → **400**. Missing entity → **404**. Handlers: `content-customization.handlers.ts`; services: `content-customization-change-set.service.ts`, `content-overlay-reset.service.ts`.

### Overlay reset outcomes (DELETE)

| Situation                                             | HTTP / code                                                                                                                                                                                                                                                                                                                                      |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Success (patch deleted)                               | **200** — seed projected row; optional `postResetReferences` when the post-commit blocker re-scan finds new character references; optional `postResetReferenceScanFailed` or `postResetWriteProjectionFailed` when post-commit scan or write-response projection fails after the delete commits (response still reflects the committed seed row) |
| No patch, `expectedOverlayVersion: null`              | **200** — idempotent seed row                                                                                                                                                                                                                                                                                                                    |
| No patch, non-null token                              | **409** `stale_revision`                                                                                                                                                                                                                                                                                                                         |
| Predicate mismatch (stale token)                      | **409** `stale_revision`                                                                                                                                                                                                                                                                                                                         |
| Character references DM-added rows                    | **409** `reset_blocked` + `blockers`                                                                                                                                                                                                                                                                                                             |
| Missing patch `generation` (not backfilled)           | **409** `overlay_generation_missing`                                                                                                                                                                                                                                                                                                             |
| Malformed patch                                       | Resettable with unreadable-revision token; blockers + ledger media release same as healthy patches                                                                                                                                                                                                                                               |
| Mongo transactions disabled + ledger media on subject | **503** `transactions_unavailable`                                                                                                                                                                                                                                                                                                               |
| Transaction failure                                   | Rolled back; **500** via existing error path                                                                                                                                                                                                                                                                                                     |

Reset deletes **only** the patch document. `ContentCampaignAccess` and unrelated patches (sibling entities, class vs subclass) are preserved. Media release uses the **ledger** (`findMediaReferencesForSubject`), not `patch.set.media`.

## Kernel (`lib/`) — type-agnostic, reused by every content type

| Module                                        | Responsibility                                                |
| --------------------------------------------- | ------------------------------------------------------------- |
| `deep-merge.ts`                               | Deep-merge objects; arrays/primitives replace                 |
| `resolve-catalog.ts`                          | Apply overlays and homebrew into the effective list           |
| `project-content-read-model.ts`               | Strip or attach manager overlay fields + `customization`      |
| `apply-content-list-read-projection.ts`       | List/write projection wiring + customization summary map      |
| `build-content-customization-summaries.ts`    | Contracts change summary for list rows and change-set GET     |
| `content-customization-change-set.service.ts` | Full change set for customization GET routes                  |
| `content-overlay-reset.service.ts`            | Reset availability + transactional overlay DELETE             |
| `assert-slug-available.ts`                    | Homebrew slug guard (no campaign dupes; no system shadowing)  |
| `homebrew-summary.service.ts`                 | Hub card counts — one round trip over resolved catalogs       |
| `content-type-config.ts`                      | `ContentTypeConfig` — the per-type wiring the kernel consumes |

Each content type contributes only a body schema (in `@rpg/contracts`) + a
`*.config.ts` exporting a `*Registration` (`read` + `write`, optional paired
`resolveForCampaign` + `resolveListForCampaign`), registered once in `content-types.ts`.

**Configuration vs stored overlay failures:** missing `overlayParticipantId` on a type
that has stored patches makes `resolveCatalog` **throw** (deploy/test drift guards in
`patch-model-overlay-drift.test.ts`). Malformed stored overlays become per-row
`overlayFailures` instead — see contracts `system-overlay/README.md`.

**Records-only consumers:** `resolveCatalogForCampaign` / `resolveContentForCampaign`
(search, hub summaries, organization member roster lookup) intentionally omit
overlay-failure rows. `listClasses` resolves subclasses once per request and passes that
result into `resolveSubclassClassListSlice` for summaries and
`unresolvedSubclassOverlayCount`.
Authoritative delete guards load catalogs via
`loadOverlayAwareCatalogRows` (`overlay-failure-seed-referrers`) so unresolved overlay
**seed** bodies still participate in spell, monster equipment/skill/class, and related
blocker indexes without being treated as resolved domain entities.

- `POST /api/campaigns/:campaignId/content/:contentType` — create homebrew (`status` in request body; defaults to `published`)
- `PATCH /api/campaigns/:campaignId/content/:contentType/:entityId` — update
  homebrew or upsert a system overlay patch (owner/co-owner only)
- `POST /api/campaigns/:campaignId/content/:contentType/:entityId/publish` —
  promote a homebrew draft to published (owner/co-owner only)
- `GET /api/campaigns/:campaignId/content/:contentType/:entityId/demotion-availability` —
  advisory demote preflight (owner/co-owner only)
- `POST /api/campaigns/:campaignId/content/:contentType/:entityId/demote` —
  demote published homebrew to draft (owner/co-owner only; `409` when blocked)
- `GET /api/campaigns/:campaignId/content/:contentType/:entityId/deletion-availability` —
  advisory delete preflight (owner/co-owner only)
- `GET /api/campaigns/:campaignId/content/:contentType/:entityId/usage` —
  informational character usage references (any campaign role; registration-gated)
- `DELETE /api/campaigns/:campaignId/content/:contentType/:entityId` — delete homebrew
  (owner/co-owner only; `409` when blocked by character usage)
- `GET /api/campaigns/:campaignId/content/:contentType/:entityId/campaign-access-availability` —
  advisory availability-off preflight (owner/co-owner only)
- `PATCH /api/campaigns/:campaignId/content/:contentType/:entityId/campaign-access` —
  persist campaign access (`available`, `visibilityMode`, `participantIds`; `409` when
  turning off is blocked by character usage)
- Nested subclasses: `GET/PATCH …/classes/:classId/subclasses/:subclassId/campaign-access*`
  (same semantics; `targetType: 'subclasses'` in `ContentCampaignAccessModel`)

List responses attach resolved `campaignAccess` on every row (default available /
`all_players`). When a type registers batch usage sources, rows also include
`usedBy` / optional `usedBySummary`, and the response may include
`usageSummaryLabels` + `overviewUsageScope` (descriptive metadata for overview
chrome — does not change resolver topology). See
`lib/content-usage/` and [`docs/content-types.md`](../../../../../docs/content-types.md)
§ Delete homebrew content.

Availability-off hides future discovery only — it does not remove
existing character references. See
[`lib/content-campaign-access-policy.test.ts`](lib/content-campaign-access-policy.test.ts).

`GET /api/campaigns/:campaignId/content/:contentType` filters `status: 'draft'` records
for campaign members who are not `owner`/`co-owner`.

See `lib/content-write.service.ts`, `lib/content-status.service.ts`, and each type's
`*Registration.write` in `*.config.ts`.

### Write baseline regression (eight participants)

Service-level homebrew create, homebrew update, and system overlay patch for
every overlay participant (including `monsters` and nested `subclasses`) are
covered in [`lib/content-write-baseline.test.ts`](lib/content-write-baseline.test.ts).
List isolation for malformed overlays lives in
[`lib/resolve-catalog-overlay-failures.integration.test.ts`](lib/resolve-catalog-overlay-failures.integration.test.ts).
HTTP POST/PATCH smoke tests live in
[`content.routes.test.ts`](content.routes.test.ts) (`content write routes`).
Run these before landing spell-resolution or subclass persistence work.

## Homebrew hub summary

Mounted under `/api/campaigns/:campaignId/homebrew`.

| Method | Path       | Role   | Description                                                                                        |
| ------ | ---------- | ------ | -------------------------------------------------------------------------------------------------- |
| GET    | `/summary` | member | Resolved catalog counts for hub cards (`HOMEBREW_SUMMARY_CONTENT_TYPE_KEYS` in `content-types.ts`) |

System seed records ship from `@rpg/catalog`; the API never stores a full catalog copy.

## Attribution

The SRD 5.2.1 seed is CC-BY-4.0; see the repo-root [`NOTICE`](../../../../../NOTICE).
