# System overlay (version 1)

Campaign managers edit **system** catalog records by storing a versioned overlay on the seed body. Homebrew records are full documents — they do not use this primitive.

## Stored shape

Mongo patch documents use `contentStoredOverlayPatchSchema` (`campaignId`, `targetId`, `patch: StoredOverlay`).

- **`generation`** (top-level UUID on the Mongo document, beside `patch`) — assigned on insert, never rewritten. Readable even when `patch` is malformed. Missing `generation` makes the row **`overlay-generation-missing`** (unresolved); writes and resets fail closed until backfilled (see **Generation backfill**).
- **`patch.version: 1`** — only supported overlay format today.
- **`patch.revision`** — monotonic integer inside the stored overlay.
- `set` / `clear` / `restore` / `collections` — sparse deltas only; identity collections never store untouched seed rows wholesale.

Wire persistence uses `pruneStoredOverlayForWire` so optional fields are omitted (BSON must not retain `null` leaves).

**Read model (resolved system rows):** `overlayVersion: string | null` replaces legacy revision fields on the wire. `null` when there is no patch document. Clients send **`expectedOverlayVersion`** on system PATCH and overlay DELETE (see `EXPECTED_OVERLAY_VERSION_FIELD` in `system-overlay-update.ts`). Stale tokens return HTTP **409** `stale_revision`.

## Concurrency token (`overlay-version.ts`)

The version token is opaque on the wire — use `encodeOverlayVersion` / `decodeOverlayVersion` only in contracts/API; clients treat it as an opaque string.

| Decoded shape                            | When                                                |
| ---------------------------------------- | --------------------------------------------------- |
| `{ generation, revision: number }`       | `patch.revision` is a readable non-negative integer |
| `{ generation, revision: 'unreadable' }` | Patch missing, non-object, or revision not readable |

`overlayVersionPredicate(token)` builds the Mongo filter for **PATCH updates** and **overlay DELETE** so generation + revision stay matched under Mongo evaluation (readable revisions use scalar `$expr` equality; unreadable revisions match non-readable stored shapes). **`null` `expectedOverlayVersion` on PATCH** is insert-only: the API uses `insertOne` guarded by the unique `(campaignId, targetId)` index (duplicate key → **409** `stale_revision`). The null predicate is a non-match guard, not an update selector. Updates never target unreadable-revision documents because malformed stored overlays fail closed on write.

After delete + re-create, a new `generation` closes the ABA case against a stale editor token.

## Change model (`changes/`)

One policy walker drives all participants — no participant-specific branches. Primitives are reused from this module (`overlayValueEqual`, identity/order helpers, `overlayTouchesField` from `resolve-core.ts`).

| Export                              | Role                                                           |
| ----------------------------------- | -------------------------------------------------------------- |
| `walkOverlayChanges`                | Walk compiled `OverlayPolicyNode` with a sink                  |
| `resolveSystemOverlayChanges`       | Collecting sink → `OverlayChangeSet` (entries + `diagnostics`) |
| `resolveSystemOverlayChangeSummary` | Counting sink → `ContentCustomizationSummary` (no values)      |
| `summarizeOverlayChanges`           | Derive summary from a change set (must match counting sink)    |

**Counting unit:** a top-most identity row or a leaf value outside identity rows. Row-level changes fold nested scalars, nested identity collections, and union branch switches into **one** `changed` row entry (`fieldChanges`); they do not inflate the five category counts.

**`ContentCustomizationSummary`:** `{ state, storedPatch, hasDiagnostics, counts, overlayVersion }`.

| `state`      | Meaning                                                       |
| ------------ | ------------------------------------------------------------- |
| `unmodified` | No change entries                                             |
| `modified`   | One or more entries                                           |
| `unresolved` | Parse/apply failure or walker failure; **`counts` is `null`** |

`storedPatch`: `none` vs `present` distinguishes a clean unpatched row from a **persisted no-op** (`present` + `unmodified`). `hasDiagnostics` reflects hidden overlay data (`identityConflicts`, `orphanedSeedOverrides`) without changing `state` or counts.

**`counts` (five categories + total):** each maps 1:1 to entry `unit` / `kind` — consumers must not reclassify.

- `changedValueCount` — `unit: 'value'`, `kind: 'changed'`
- `changedItemCount` — `unit: 'row'`, `kind: 'changed'`
- `reorderedListCount` — `unit: 'order'` (authored collections only)
- `addedItemCount` / `removedItemCount` — `unit: 'row'`, `kind: 'added' | 'removed'`
- `totalCount` — sum of the five; equals entry count

Entry `path` is the overlay **form path** (dotted, no brackets) — same convention as `seedRowIdsByPath` and stored `collections` keys. Stable entry `key`: `path`, `path#rowId`, or `path#order`.

Optional `touched` limits walks to fields the stored overlay touches (exported from `resolve-core.ts`). Pruned (`touched`) and unpruned (`touched: 'all'` in tests) walks must agree.

## List filter (`content-customization-filter.ts`)

`matchesContentCustomizationFilter(row, filter)` with vocabulary `CONTENT_CUSTOMIZATION_FILTER_TERM` / `CONTENT_CUSTOMIZATION_FILTER_ENTRIES`:

| Filter       | Matches                                                               |
| ------------ | --------------------------------------------------------------------- |
| `all`        | Every row, including homebrew and `unresolved`                        |
| `modified`   | System rows with `customization.state === 'modified'`                 |
| `unmodified` | System rows with `state === 'unmodified'` (includes persisted no-ops) |

`unresolved` rows (typically in `overlayFailures`) match only `all`. Plan B applies the predicate client-side after visibility and other filters, then count → paginate on the dashboard `ContentOverviewTable` list path (no second ordering helper).

## Reset contracts (`overlay-reset-contracts.ts`)

Types for Plan B and the API:

- `ContentOverlayResetAvailability` — `{ status: 'allowed' }` or `{ status: 'blocked', blockers }`
- `ContentOverlayResetRequest` — `{ expectedOverlayVersion: string | null }`
- `ContentOverlayResetResult` — optional `postResetReferences` (`ContentUsageBlocker[]`) after a successful DELETE when characters gained references in the accepted post-commit window; optional `postResetReferenceScanFailed` / `postResetWriteProjectionFailed` when post-commit scan or write-response projection fails after commit (delete still stands)

Candidate blocker ids: DM-added identity rows from overlay `additions` (tolerant scan when unresolved). `identityConflicts` ids excluded. Characters with **any** campaign participation (open or closed) are scanned.

## Generation backfill

`tools/scripts/backfill-overlay-patch-generations.mjs` sets missing top-level `generation` on the eight overlay patch collections only. Idempotent (`generation: { $exists: false }` guard), never mutates `patch`. Supports `--dry-run`. Run against **local dev** Mongo only — do not run `delete-all-campaign-patches.mjs`.

## Read / write

- **Read:** `applyStoredOverlay(seed, stored, policy)` → domain body (+ diagnostics).
- **Write:** dashboard/API builds `ObjectDelta` intent → `reconcileOverlayUpdate` → next `StoredOverlay`.

Unversioned or malformed stored documents **fail closed** at read. `legacy-array` and `LegacyHold` retention are rejected in this environment.

## Plan B consumable contracts

Customization UI (Plan B) should import from `@rpg/contracts` only — no parallel change math.

**Types:** `OverlayChangeSet`, `OverlayChangeEntry`, `ContentCustomizationSummary`, `catalog` read-model `customization` field, `overlayVersion`, `CONTENT_CUSTOMIZATION_FILTER_*`, `matchesContentCustomizationFilter`, `ContentOverlayResetAvailability`, `ContentOverlayResetResult`.

**Counts:** render each nonzero category from `counts` with its own copy; never sum categories for display logic. Drawer section totals = entries per section grouped by `path` (+ `rowId`); section totals must sum to `totalCount`.

**Entries:** label from `kind` (`changed` / `added` / `removed`); `unit` selects layout (value diff, row + folded detail, order diff). Formatting and section headers are Plan B.

**Authorization:** `customization`, change sets, and overlay manager metadata are **manager-only** (`isCampaignManager` / `CAMPAIGN_MANAGE_ROLES`). API strips them for other viewers; Plan B gates with `useCanManageCampaign`.

**Lists:** `customization` on manager system list rows; `overlayFailures` carry `unresolved` + `overlayVersion`; system PATCH and overlay DELETE responses use the same projected list-row shape for cache replacement.

**Reset flow:** `GET …/overlay/reset-availability` then `DELETE …/overlay` with `expectedOverlayVersion`. Success body is the projected entity (+ optional `postResetReferences`). Invalidate list query keys; nest change-set queries under the list prefix.

**States to surface:** `modified` and `unresolved` need UX; `unmodified` and persisted no-op (`present` + `unmodified`) show no customization indicator.

HTTP route wiring and projection live in [`apps/api/src/features/content/README.md`](../../../../../../../apps/api/src/features/content/README.md).

## Future formats

When a real `version: 2` is required:

1. Add a version branch in `parseStoredOverlayInput`, `applyStoredOverlay`, and `reconcileOverlayUpdate`.
2. Document migration only if production data exists (not required for dev-only cutover).
3. Do not add parallel merge paths or partial-body patch schemas.

Policy compilation, intent building, and tests live beside this module (`apply.ts`, `reconcile.ts`, `build-intent.ts`, `changes/`, …).

## Catalog resolve failures (read path)

| Kind                       | Meaning                                                                                                                    | Consumer behavior                                                                                  |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| **Configuration error**    | Stored patch exists but the content type has no `overlayParticipantId`                                                     | `resolveCatalog` **throws** — fix wiring before deploy (`patch-model-overlay-drift` in `@rpg/api`) |
| **Stored overlay failure** | Unversioned document, apply/reconcile rejection, unsupported retention, or **missing `generation`** on a wired participant | Row omitted from resolved `records`; entry in `overlayFailures` for list/management surfaces       |

Public list and API transport messages for those failures come from `catalogOverlayListFailureMessage` (`catalog-overlay-list-failures.ts`). `@rpg/api` `throwOverlayFailure` consumes the same mapping; validation-issue details remain on the write path only.

Search, hub summaries, and other **records-only** consumers use `resolveCatalogForCampaign` and intentionally omit `overlayFailures`. Destructive-operation indexes that must still see seed references use `loadOverlayAwareCatalogRows` in `@rpg/api` (see content README).
