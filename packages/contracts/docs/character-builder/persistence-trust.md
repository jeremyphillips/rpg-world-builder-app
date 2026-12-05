# Builder persistence and API trust

How character create bodies reach MongoDB, what the API enforces vs what it
stores verbatim, and which guarantees are **not** provided today. This records
the trust matrix from the character-builder architecture initiative — not a
roadmap for server-side mechanical re-resolution.

Dashboard and Quick NPC flows are **honest writers**: they call
`finalizePcCharacterBuild` / `finalizeNpcCharacterBuild` (or import finalizers),
then `POST` the result. A client that posts JSON directly is outside that path;
finalizers and ESLint do not constrain it.

## End-to-end picture

```text
Builder draft  →  finalize*CharacterBuild  →  resolveCharacterBuild + validateCharacterBuild
                                                      ↓
                                              CreateCharacterInput / CreateNpcRequestInput
                                                      ↓
                                              POST (characters | campaigns/…/npcs | onboarding/complete)
                                                      ↓
                                              Zod (+ route-specific asserts) → repository save

Import adapt   →  finalizeCharacterImport / finalizeNpcCharacterImport
                 (assembleImportCreateCharacterInput — not resolveCharacterBuild)
                                                      ↓
                                              same POST routes as above
```

The API **never** calls `resolveCharacterBuild` or `validateCharacterBuild`.
Mechanical authority for honest writers lives in `@rpg/contracts` finalizers;
persistence trusts the wire snapshot except where noted below.

## Writers and routes

| Writer                            | HTTP route                                                              | Wire shape                     | Typical client finalizer                                     |
| --------------------------------- | ----------------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------ |
| Standalone PC                     | `POST /api/characters`                                                  | `CreateCharacterInput`         | `finalizePcCharacterBuild`                                   |
| Campaign PC onboarding (new)      | `POST /api/campaigns/:campaignId/onboarding/complete` (`source: 'new'`) | `CreateCharacterInput` on body | `finalizePcCharacterBuild`                                   |
| Campaign PC onboarding (existing) | same (`source: 'existing'`)                                             | character id only              | — (stored sheet)                                             |
| Campaign NPC / full builder       | `POST /api/campaigns/:campaignId/npcs`                                  | `CreateNpcRequestInput`        | `finalizeNpcCharacterBuild`                                  |
| Quick NPC                         | same                                                                    | same                           | `finalizeNpcCharacterBuild` after `resolveAutomaticNpcBuild` |
| Import PC                         | `POST /api/characters`                                                  | `CreateCharacterInput`         | `finalizeCharacterImport`                                    |
| Import NPC                        | `POST /api/campaigns/:campaignId/npcs`                                  | `CreateNpcRequestInput`        | `finalizeNpcCharacterImport`                                 |

Entry surfaces and acquisition kinds →
[dashboard character acquisition](../../../../apps/dashboard/docs/character-acquisition.md).

## Per-writer: server behavior vs trusted snapshot

### Standalone PC (`POST /api/characters`)

**Server does**

- Rejects client-supplied `id`, `userId`, `createdAt`, `updatedAt`, `campaignId`
  (`rejectServerAssignedCharacterFields` before Zod).
- Parses `createCharacterInputSchema` (structural Zod on the body).
- `assertStandalonePcCreateRestrictions`: `characterType` must be `pc`;
  `rulesetId` must be a supported system ruleset.
- Assigns `userId` from session, forces `characterType: 'pc'`, initializes
  `vital` via `createDefaultCharacterVitalState()` (client `vital` omitted from
  schema).
- `assertCharacterXpMutationAllowed` on classes + xp.

**Server does not**

- Campaign content-id eligibility (species/class/subclass discovery, spell/equipment
  warnings, etc.).
- Re-run builder choice quotas, equipment purchase rules, or magic-item policy.
- Recompute HP, proficiencies, equipment rows, or spells from catalog.

**Trusted from client snapshot**

- Identity and sheet fields that pass Zod: classes, species, ability scores,
  **hitPoints**, proficiencies, spells, equipment, wealth, narrative, feats, xp,
  and all embedded content ids inside those structures.

### Campaign PC onboarding — new character (`onboarding/complete`, `source: 'new'`)

**Everything in standalone PC**, plus before save:

- `createCharacterInputSchema` re-parse in
  `resolveNewCharacterCandidate`.
- `rulesetId` must match the campaign.
- `characterType` must be `pc`.
- `resolveCharacterCampaignEligibility` on a projected
  `CharacterEligibilitySubject`:
  - participation / ownership (`resolveCharacterParticipationEligibility`);
  - structural Zod (`resolveCharacterStructuralEligibility`);
  - campaign starting level (`resolveCharacterStartingLevelEligibility`);
  - content references via `buildCampaignContentEligibilityIndex` +
    `resolveCharacterContentEligibility` (species/class/subclass blocking;
    equipment, spells, feats, proficiencies as warnings when undiscoverable).

**Still trusted / not re-derived**

- Choice-set satisfaction, derived loadout rows, and numeric HP — same snapshot
  semantics as standalone.
- Onboarding does **not** re-check builder `finalSubmit` rules (choice min/max,
  equipment gold, etc.).

### Campaign PC onboarding — existing character (`source: 'existing'`)

Loads the user-owned PC, then runs the same eligibility stack on the **stored**
sheet (with viewer `{ kind: 'pc', characterIds: [id] }` for discovery). No new
create body; persistence is participation assignment, not a full sheet rewrite.

### Campaign NPC and Quick NPC (`POST /api/campaigns/:id/npcs`)

**Server does**

- Rejects client `id`, `userId`, `characterType`, `campaignId`, timestamps.
- Parses `createNpcRequestInputSchema`; optional `relationshipEdges` for nested
  create flows.
- Campaign must exist; `rulesetId` must match campaign ruleset.
- `assertNpcCreateRequestRestrictions` (supported system ruleset).
- Level-zero NPC policy: no classes at level 0; campaign patch must enable level-zero
  NPCs (`assertLevelZeroNpcCreatePermitted`).
- Assigns `characterType: 'npc'`, default `vital`, creates open campaign
  participation (and relationship edges when supplied).

**Server does not**

- Onboarding-equivalent `resolveCharacterContentEligibility` (no content index
  on this route).
- Builder `finalSubmit` or `resolveCharacterBuild`.

**Trusted from client snapshot**

- Same sheet fields as PC create (NPC schema), including derived HP and loadout
  payloads produced by honest finalizers or import.

Quick NPC uses `resolveAutomaticNpcBuild` then the same `finalizeNpcCharacterBuild`
→ POST path as the full builder; trust boundaries are identical at the API.

### Import PC and NPC

Import adapters produce a `CharacterImportResult`; finalizers map it to the same
wire shapes as build:

- PC: `finalizeCharacterImport` → `assembleImportCreateCharacterInput` →
  `POST /api/characters`.
- NPC: `finalizeNpcCharacterImport` → `POST /api/campaigns/:id/npcs`.

The sheet was **not** produced by `resolveCharacterBuild`. Adaptation copies
and normalizes importer fields; the API layer treats the POST body like any other
snapshot (standalone vs NPC rules above).

## Dispositions (policy decisions)

| Topic                                                                 | Decision                                                                                                                                                                                                                                                  |
| --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Server-owned identity and `vital`                                     | **Keep.** API assigns ids, ownership, timestamps, and default vital; wire schemas omit those fields.                                                                                                                                                      |
| Structural Zod                                                        | **Keep.** `createCharacterInputSchema` / `createNpcRequestInputSchema` gate shape; onboarding also uses structural eligibility.                                                                                                                           |
| Onboarding eligibility                                                | **Keep.** Campaign ruleset match, starting level, participation, and content-reference checks for new/existing PC assignment only.                                                                                                                        |
| Client-authored content ids inside snapshot                           | **Store as sent** when Zod passes. No server rewrite of species, class, spell, or equipment ids.                                                                                                                                                          |
| Client-derived numbers (HP, modifiers implicit in rows, wealth, etc.) | **Snapshot for this initiative.** Server does not recompute from catalog; rejecting disagreements is a later initiative.                                                                                                                                  |
| Multiclass                                                            | **Unsupported.** Honest builder finalizers emit a single class row. `validateMulticlass` exists in contracts but is **not wired** to finalize, validation, or API create. A multiclass-shaped body could pass permissive Zod until explicitly restricted. |

## Deferred API follow-up (not implemented)

**Standalone PC and NPC create** do not run the same campaign content-reference
check as onboarding (`resolveCharacterContentEligibility` over
`buildCampaignContentEligibilityIndex`). For any caller who can already POST to
those routes, unknown or undiscoverable catalog ids are a **real policy bypass**
relative to onboarding — closing that gap is **not** part of the honest-writer
dashboard work.

**Owned by the API (future):** before save on `POST /api/characters` and
`POST /api/campaigns/:campaignId/npcs`, invoke the same content-reference
eligibility used for onboarding new-character completion (scoped appropriately:
ruleset-wide index for standalone PC, campaign index for NPC). **This document
names that follow-up so it is not treated as done.**

## Related modules

| Area                  | Location                                                               |
| --------------------- | ---------------------------------------------------------------------- |
| PC create route       | `apps/api/src/features/character/`                                     |
| NPC create            | `apps/api/src/features/campaign/npc/npc.service.ts`                    |
| Onboarding completion | `apps/api/src/features/campaign/participation/character-assignment/`   |
| Eligibility contracts | `packages/contracts/src/rpg/runtime/campaign-eligibility/`             |
| Builder finalize      | `packages/contracts/src/rpg/runtime/character-builder/finalize/`       |
| Import finalize       | `packages/contracts/src/character-import/finalize-character-import.ts` |

Automatic NPC resolution (pre-POST draft completion) →
[automatic-build-resolution.md](./automatic-build-resolution.md).
