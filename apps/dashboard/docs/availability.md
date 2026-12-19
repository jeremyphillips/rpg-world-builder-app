# Campaign availability (reasons + UI)

UI-derived campaign availability for content authoring and read-only surfaces.
Nothing here is persisted — reasons are computed from resolved campaign rules,
form toggle state, and feature-specific producers.

Generic status chrome lives in `@rpg/ui` (`Alert`, status tokens). Dashboard
shared lib: [`apps/dashboard/src/lib/availability/`](../src/lib/availability/).

Broad **Available** / **Unavailable** labels, tones, and indicators for body
rows, master-detail headers, vocabulary availability, customization comparisons,
and campaign-access table filters are owned by
[`availability-status-summary.lib.ts`](../src/lib/campaign-availability/availability-status-summary.lib.ts)
(`AVAILABILITY_STATUS_*`, `selectAvailabilityStatus`, `resolveAvailabilityStatusLabel`).
Feature modules import that owner — do not duplicate the literal strings.

## Model

```ts
type AvailabilityReason = { code: AvailabilityReasonCode; settingId?: CampaignSettingId }
type Availability = { status: 'active' | 'inactive'; reasons?: AvailabilityReason[] }
```

- **`resolveAvailability(reasons)`** — empty reasons → `{ status: 'active' }`.
- **`combineAvailabilityReasons(activeByCampaignToggle, extraReasons?)`** — merges
  optional extra reasons from feature producers. (Legacy per-row **Active in
  campaign** toggles were removed; persisted campaign access lives on
  `campaignAccess` — see content README.) The authoring control is
  `CampaignAvailabilityField` (`dialog` on full routes, in-place `disclosure` in
  overlays) — [campaign-access README](../src/features/content/lib/campaign-access/README.md).
- **`resolveAvailabilityBadge(availability)`** — master-detail rail inactive status
  badge data (`MasterDetailListBadge`, owned in this package).
- **`resolveAvailabilityAlertVariant(availability)`** — maps primary reason
  severity to `@rpg/ui` `Alert` variant.

### Severity and badge precedence

When multiple reasons apply, the **highest severity** wins for badge label and
alert variant: `destructive` > `warning` > `info`. Ties break on
`AVAILABILITY_REASON_CODES` registry order.

## Registries

### Member onboarding (campaign overview)

Campaign overview derives PC onboarding state from membership — **not** a persisted
field:

- `onboarding_incomplete` — `pc` health `awaiting_assignment` (accepted invite,
  no controlled PC yet)
- `character_added` — `pc` health `ready` (singular `controlledCharacterId` with
  matching open participation)

See `apps/api/docs/campaign-invites.md` and `campaign-overview.service.ts`.

### Viewer state (campaign list / switcher)

`GET /api/campaigns` includes `viewerState` and optional `recoveryReason` on each
`CampaignListItem` — an actionable server projection for the **current viewer**:

- `ready` — staff/observer or PC with open controlled character(s)
- `onboarding_incomplete` — PC with no control and no viewer-relevant open participation
- `control_stale` / `participation_missing` — repairable connection gaps (reconnect via onboarding; required `characterId`)
- `membership_invalid` — unsupported role; alert-only (no recovery CTA)

List API scopes open participations to controlled ∪ user-owned characters so fresh invites
into populated campaigns are not misclassified. Dashboard navigation splits **entry**
(`resolveCampaignEntryDestination` → campaign shell) from **recovery**
(`resolveCampaignRecoveryDestination` → onboarding / reconnect). Recovery hrefs derive
from `viewerState` via contracts capability helpers — not from `participationState`.
See [Character sheet routing](./character-sheet-routing.md).

### Onboarding gate (API GET/POST)

`loadCampaignOnboardingGate` is the sole API owner of onboarding eligibility
classification. GET `/onboarding-context` and POST `/onboarding/complete` map only
from its normalized arms:

| Arm               | HTTP mapping (typical)                      |
| ----------------- | ------------------------------------------- |
| `not_found`       | 404                                         |
| `forbidden`       | 403                                         |
| `integrity_error` | 500                                         |
| `complete`        | GET → complete context                      |
| `eligible`        | GET → incomplete context; POST → write path |

Classification lives in `@rpg/contracts` (`resolveCampaignOnboardingAccess`). The gate
loader must not throw for `integrity_error` — it returns that arm for transport mapping.

**Do not** branch onboarding HTTP status or navigation on `participationState.invalid`.
That coarse resolver output remains for overview roster projection and DM eligibility
only — a separate concern from viewer recovery.

### Invite handoff (not recovery routing)

Accept and continue on invite review surfaces navigate to plain
`/campaigns/:id/onboarding` (or `crossAppCampaignOnboardingPath`). That path is **invite
handoff**, not `resolveCampaignRecoveryDestination`. Both accept and continue persist
campaign selection before navigating.

### Pending invitations (dashboard cards)

`GET /api/campaign-invites/mine` feeds pending invitation cards on dashboard home
and the campaigns index. Cards link to `/app/campaign-invites/:inviteId` via
`dashboardCampaignInviteReviewPath`. Invites for campaigns the user already belongs
to are excluded server-side and again client-side before render.

### Onboarding recovery surfaces

| Surface         | Component                                                            | Role                                                                                                                                                                |
| --------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Campaign layout | `CampaignLayoutRecoveryChrome` + `CampaignOnboardingIncompleteAlert` | Persistent recovery inside `/campaigns/:id/*` (hidden on `/onboarding`); loading/error chrome when campaign row unresolved                                          |
| Dashboard home  | `CampaignRecoveryPromotionCard`, `CampaignInvitationCard`            | Invitations and finish-joining use neutral `Card` (`density="comfortable"`); reconnect uses warning `Alert` with `announcement="none"`. Index row badges unchanged. |
| Campaigns index | `CampaignDestinationItem`                                            | Every campaign status row                                                                                                                                           |

**Destination row description priority:** recovery/onboarding `supportingCopy`
(from `resolveCampaignEntryDestination`) overrides the normal meta line
(`buildCampaignDestinationDescription` → status · counts · optional last opened).
Flavor and recovery badges stay separate from the meta line.

Recovery derives from `campaign.viewerState` via contracts capability helpers
(`isCampaignViewerSelfRecoverable`, `isCampaignViewerReconnectRequired`, …).
Preferences rank promotions via `resolveCampaignRecoveryPromotions` but never suppress self-recoverable campaigns.
Accept and continue invite flows call campaign selection persistence before plain onboarding handoff.
Onboarding supports `mode: 'initial' | 'reconnect'` for setup and connection repair.

### Settings (`campaign-settings-registry.ts`)

Maps `CampaignSettingId` → rules-config location, built on the routes SSOT:

```ts
campaignSettingHref(campaignId, 'characterCreation.subclasses.enabled')
// → /campaigns/:id/homebrew/rules-config/character-configuration#subclasses
```

Section anchors match `CHARACTER_CONFIGURATION_SECTIONS` (`#multiclassing`,
`#subclasses`, …). Creation and progression also expose leaf anchors derived from form
`navigation` metadata (for example `#creation-starting-level`, `#progression-extended`).

### Reasons (`availability-reason-registry.ts`)

Per-code presentation: title, description, severity, badge label, optional
`getAction(ctx)` (link label + `href` via settings registry).

| Code                        | Severity | Action                            |
| --------------------------- | -------- | --------------------------------- |
| `subclasses-disabled`       | warning  | Enable subclasses                 |
| `multiclassing-disabled`    | info     | Edit multiclassing rules          |
| `not-available-in-campaign` | warning  | none (toggle is beside the alert) |

## Components

- **`AvailabilityBadge`** — standalone inactive chip (most rail cards flow badge
  data through master-detail instead).
- **`AvailabilityAlert`** — composes `@rpg/ui` `Alert` from the reason registry;
  single reason shows its title/description/action, multiple reasons show a
  generic title plus a bullet list.

## Master-detail integration

### Campaign rules inactive (orthogonal)

Embedded editors combine optional `resolveRowReasons` on
[`FormEmbeddedMasterDetailEditor`](../src/features/content/components/master-detail/form-embedded/form-embedded-master-detail-editor.tsx):

1. `resolveRowReasons({ row, rowKey, index })` → `AvailabilityReason[]`
2. [`resolveEmbeddedRowMeta`](../src/features/content/lib/master-detail/embedded/resolve-embedded-row-meta.ts) calls `combineAvailabilityReasons`
3. Inactive badge on the rail; [`MasterDetailEditorPanel`](../src/features/content/components/master-detail/editor/master-detail-editor-panel.tsx) renders `AvailabilityAlert` above the row form

`AvailabilityReason` codes (`subclasses-disabled`, …) explain **rules-derived**
inactive state. They are separate from persisted **`campaignAccess.available`**
broad availability on nested content that supports per-row campaign access.

### Persisted campaign access (nested master-detail)

Shared presentation lives under [`campaign-access/`](../src/features/content/lib/campaign-access/)
and [`master-detail/`](../src/features/content/lib/master-detail/)
(`collection-availability/` for Show/Hide rails, `embedded/` for FormEmbedded access adapters):

| Piece                                                                                                                                          | Role                                                                                                                                                                                                                                                                                                                                                                                              |
| ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `resolveAvailabilityVisibilitySummary` + `buildAvailabilityCountSupplement` (re-export of `buildMasterDetailAvailabilityVisibilitySupplement`) | Unified visibility line on master-detail rails: when mode is `available` and `unavailableCount > 0`, renders `N unavailable` with **Show** / **Hide** (`AvailabilityVisibilitySupplement`). Omitted when every row is available or unavailable rows are already shown. Pair-count helpers in `availability-count-summary.lib` remain for overview/table copy elsewhere — not the rail supplement. |
| `resolveBroadAvailabilityPresentation`                                                                                                         | Broad `Available` / `Unavailable` header copy — **no** player-access detail                                                                                                                                                                                                                                                                                                                       |
| `MasterDetailAvailabilityPresentation`                                                                                                         | Thin list + editor contract (`rowId`, `isAvailable`, `statusLabel`)                                                                                                                                                                                                                                                                                                                               |
| `deriveMasterDetailAvailabilityState` + `useMasterDetailAvailabilityFilter`                                                                    | Default-hide unavailable rows (**no list pinning** — unavailable rows never stay visible just because they are selected); `reconcileMasterDetailCollectionSelection` keeps selection in the visible projection or moves/clears it; explicit **Hide** can advance off an unavailable selection                                                                                                     |
| `MasterDetailPanelVisibilitySession`                                                                                                           | Optional `scopeKey` + `resetEpoch` on embedded editors — persists Show/Hide across form remounts; bumping `resetEpoch` (parent reset/discard) returns to available-only                                                                                                                                                                                                                           |
| `MasterDetailAvailabilityCapability` + `MasterDetailEditorShell`                                                                               | Central policy (`unsupported` / `boolean` / `access-settings` / `restricted`); menu toggle for booleans; unavailable status only in the header (no positive availability line)                                                                                                                                                                                                                    |

**Nested API consumer:** subclasses via [`NestedResourceMasterDetailEditor`](../src/features/content/components/master-detail/nested-resource/nested-resource-master-detail-editor.tsx) (subsystem barrel; restricted to this tab) on [`ClassSubclassesTab`](../src/features/content/classes/components/class-subclasses-tab.tsx).

**Form-embedded consumers** use [`FormEmbeddedMasterDetailEditor`](../src/features/content/components/master-detail/form-embedded/form-embedded-master-detail-editor.tsx) with `access={{ kind: 'availability', fieldName: 'available' }}` — ellipsis **Available in campaign** toggle (specialized rows keep staged dialogs):

- class **Features** (`classBodyFeatureSchema.available`)
- class **Character creation** starting choices
- species **traits**
- monster **traits** and **actions** (all three sections)

Heritage options use body `campaignAccess`. Starting-equipment packages still inherit parent access only.

Consumers build one `MasterDetailAvailabilityPresentation[]` and pass the same objects to
list filter/counts and the selected editor header. Persistence stays consumer-owned
(`CampaignAvailabilityField`, save session, PATCH).

## Adding a reason code

1. Extend `AvailabilityReasonCode` and `AVAILABILITY_REASON_REGISTRY` in
   `availability-reason-registry.ts` (copy, severity, badge, optional action).
2. If the reason links to campaign settings, add `CampaignSettingId` +
   `CAMPAIGN_SETTINGS_REGISTRY` entry (reuse `configSection.id` from character
   configuration field registry for the `#anchor`).
3. Export from `index.ts`; add unit tests for href/action resolution and badge
   precedence if severity overlaps existing codes.

## Producing reasons from a feature

Pass `resolveRowReasons` from a tab that uses `FormEmbeddedMasterDetailEditor`,
or render `AvailabilityAlert` directly for banners:

```ts
resolveRowReasons: ({ row }) =>
  isSubclassChoiceFeatureRow(row) && !campaignRulesFromCtx(formCtx).subclassing.enabled
    ? [{ code: 'subclasses-disabled', settingId: 'characterCreation.subclasses.enabled' }]
    : []
```

For standalone surfaces (species rules tab, subclasses tab banner), build
`availability` with `resolveAvailability([{ code, settingId? }])` and pass
`context={{ campaignId }}`.

Use `campaignRulesFromCtx(formCtx)` in forms; `useCampaignRules(campaignId)` on
read-only routes.

## Read-only hide vs authoring inactive

| Surface                                         | Subclass choices disabled                                                                               |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| **Authoring** (features editor, subclasses tab) | Rows stay visible; Inactive badge + `AvailabilityAlert`; content remains in form state and save payload |
| **Read-only** (class detail, progression table) | Hide subclass list/copy and filter `subclass-choice` features from display                              |

Re-enabling the campaign rule clears badges/alerts without mutating stored
content.

## UI availability reasons vs catalog eligibility

`AvailabilityReason` codes (inactive badges, alerts, rail chips) explain **why a row
looks inactive in authoring UI** — for example subclasses disabled by campaign rules.
They are **not** the SSOT for combobox or catalog picker eligibility.

Picker and relationship surfaces derive selectable sets from content resolution policy:

- **`forReference()`** — world-graph and definition references (location parent, org↔location, spell/class links)
- **`forCampaignUse()`** — campaign-use metadata such as org member class affinity chips
- **`forPlay(playActor)`** — character consumption (builder, Quick NPC, recommendations)

## Catalog list scopes

Campaign content list routes take `catalogScope`:

| Scope     | Query                                 | Who                                         | What it filters                                                   | What it authorizes                                                     |
| --------- | ------------------------------------- | ------------------------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Play      | `catalogScope=play` plus a play actor | Builder, picker, Quick NPC, recommendations | Playability for that actor, including availability                | Acquisition and play for that actor                                    |
| Reference | `catalogScope=reference`              | Campaign PC detail and NPC detail           | Viewer visibility only: drafts, `dm_only`, and `specific_players` | Nothing. A reference-scope row never authorizes acquisition or a write |
| Discovery | omitted                               | Overview and search lists                   | Discovery policy, including availability                          | Existing list behavior                                                 |

Reference ignores `available: false` and audience `none`, so a persisted item still resolves after the GM turns availability off. It still hides drafts and `dm_only` from non-managers. Builder, picker, and Quick NPC stay on the play scope.

Dashboard ESLint guards block raw list hooks and local `status === 'draft'|'published'`
filters in picker modules. See `dashboardContentPickerPolicyGuards` in
`apps/dashboard/eslint.config.js`.

## Species three-tier availability

| Tier                 | Rows                 | Persisted shape          | Authoring rail                  | Runtime                                         |
| -------------------- | -------------------- | ------------------------ | ------------------------------- | ----------------------------------------------- |
| **Species**          | top-level entity     | overlay `campaignAccess` | overlay field (unchanged)       | species gate                                    |
| **Heritage options** | `heritage.options[]` | body `campaignAccess`    | **local** child access          | `resolveEffectiveCampaignAccess(parent, child)` |
| **Species traits**   | `traits[]`           | body `available?`        | **local** `available !== false` | inherit species + trait boolean                 |

**Local vs effective authoring:** the left rail, visibility filter, and panel session use
**local child state** only — making a species unavailable does **not** hide heritage rows that
remain locally available. Effective narrowing surfaces in the editor header/dialog
copy and in runtime filtering.

**Body-bound heritage adapter:** embedded heritage rows use
`buildBodyCampaignAccessFormFields` (parent-form RHF binding, UI narrowing hints).
Do **not** mount `CampaignAvailabilityField` on heritage options — it owns overlay
PATCH and save-session integration.
