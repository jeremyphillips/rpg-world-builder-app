# Builder persistence and API trust

How character create bodies reach MongoDB, what the API enforces vs what it
stores verbatim, and which guarantees are **not** provided today. This records
the trust matrix from the character-builder architecture initiative — not a
roadmap for server-side mechanical re-resolution.

Dashboard and Quick NPC flows are **honest writers**: they call
`finalizePcCharacterBuild` / `finalizeNpcCharacterBuild` (or import finalizers),
then POST the result. A client that posts JSON directly is outside that path;
finalizers and ESLint do not constrain it unless the API route server-finalizes
or rejects the body (see below).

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
                                              same POST routes as above (import snapshot wire shape)
```

For **standalone PC create** and **onboarding `source: 'new'`**, the API loads
catalog and ruleset/campaign patch, assembles `CharacterBuildContext` in
`@rpg/contracts`, runs `finalizePcCharacterBuild`, and persists the finalizer
output. The request body carries a **builder draft only** — not a
`CharacterBuildContext` and not a pre-finalized `CreateCharacterInput`.

**Import** still posts a finalized `CreateCharacterInput` snapshot and does not
run `resolveCharacterBuild`. **NPC create** is unchanged. **Existing-character
onboarding** still runs campaign eligibility on the stored sheet and does not
reconstruct a draft or re-run `finalSubmit`.

Mechanical authority for honest dashboard writers still lives in
`@rpg/contracts` finalizers; persistence trusts the wire snapshot on import,
NPC, and legacy paths except where noted below.

## Writers and routes

| Writer                            | HTTP route                                                              | Wire shape                 | Server finalize                 |
| --------------------------------- | ----------------------------------------------------------------------- | -------------------------- | ------------------------------- |
| Standalone PC (builder)           | `POST /api/characters`                                                  | `{ rulesetId, draft }`     | yes                             |
| Import PC                         | `POST /api/characters`                                                  | `CreateCharacterInput`     | no (snapshot)                   |
| Campaign PC onboarding (new)      | `POST /api/campaigns/:campaignId/onboarding/complete` (`source: 'new'`) | `{ source: 'new', draft }` | yes                             |
| Campaign PC onboarding (existing) | same (`source: 'existing'`)                                             | character id only          | no (stored sheet + eligibility) |
| Campaign NPC / full builder       | `POST /api/campaigns/:campaignId/npcs`                                  | `CreateNpcRequestInput`    | no                              |
| Quick NPC                         | same                                                                    | same                       | no                              |
| Import NPC                        | `POST /api/campaigns/:campaignId/npcs`                                  | `CreateNpcRequestInput`    | no (snapshot)                   |

Typical dashboard clients still finalize in the browser for UX, then will POST
drafts once consumers are updated. **Authoritative** mechanical validation for
builder create paths is on the API after this change.

Entry surfaces and acquisition kinds →
[dashboard character acquisition](../../../../apps/dashboard/docs/character-acquisition.md).

## Per-writer: server behavior vs trusted snapshot

### Standalone PC (`POST /api/characters`)

**Builder body (`{ rulesetId, draft }`)**

- Rejects client-supplied `id`, `userId`, `createdAt`, `updatedAt`, `campaignId`
  on the envelope (`rejectServerAssignedCharacterFields` before Zod).
- Parses `createPcCharacterFromBuilderDraftBodySchema`.
- Loads system catalog + standalone ruleset patch, assembles `StandaloneBuildContext`
  (`resolveStandaloneBuildContext` in `@rpg/contracts`; catalog/patch loaders in
  `@rpg/api`).
- Runs `finalizePcCharacterBuild` — failures return `pc_character_build_invalid`
  with builder validation issues; nothing is persisted.
- Validates optional `draft.class.subclassId` against the loaded builder catalog and
  campaign subclassing rules (`validateSubclassSelection` inside finalize); forged,
  wrong-parent, premature, disabled, or hidden ids block create rather than being stripped
  silently.
- Then applies the same standalone restrictions and `createPcRecord` as below.

**Import snapshot (`CreateCharacterInput`)**

- Same as the pre-server-finalize standalone path: structural Zod only; no
  `finalizePcCharacterBuild`.

**Server does (both paths after sheet exists)**

- `assertStandalonePcCreateRestrictions`: `characterType` must be `pc`;
  `rulesetId` must be a supported system ruleset.
- Assigns `userId` from session, forces `characterType: 'pc'`, default `vital`.
- `assertCharacterXpMutationAllowed` on classes + xp.

**Server does not**

- Campaign content-id eligibility (species/class/subclass discovery, etc.) on
  standalone create — see deferred follow-up below.

**Trusted on import snapshot only**

- Choice-set satisfaction, derived loadout rows, and numeric HP — client snapshot
  semantics. **Not** trusted on builder POST after server finalize.

### Campaign PC onboarding — new character (`onboarding/complete`, `source: 'new'`)

**Server does**

- Parses `draft` via `characterBuilderDraftSchema` on the completion input.
- Loads campaign ruleset patch and play-scoped builder catalog; assembles
  `CampaignPcBuildContext` (API loaders + `resolveCampaignBuildContext`).
- Runs `finalizePcCharacterBuild` inside the assignment flow — `build_invalid`
  returns 400 and **persists nothing** (no character, control, or participation).
  Optional `class.subclassId` is subject to the same trusted subclass validation as
  standalone create when present on the draft.
- On success, runs campaign eligibility on the **finalized** sheet before the
  assignment transaction (`resolveCharacterCampaignEligibility`).

**Server does not**

- Trust a client-supplied `CreateCharacterInput` or `CharacterBuildContext` on
  this route.

### Campaign PC onboarding — existing character (`source: 'existing'`)

Loads the user-owned PC, then runs the same eligibility stack on the **stored**
sheet (with viewer `{ kind: 'pc', characterIds: [id] }` for discovery). No new
create body; persistence is participation assignment, not a full sheet rewrite.
Hit points, wealth, loadout, and choice-set state are **not** recomputed.

### Campaign NPC and Quick NPC (`POST /api/campaigns/:id/npcs`)

Unchanged — see prior matrix. No server `finalizePcCharacterBuild`.

### Import PC and NPC

Import adapters produce a `CharacterImportResult`; finalizers map it to the same
wire shapes as build:

- PC: `finalizeCharacterImport` → `assembleImportCreateCharacterInput` →
  `POST /api/characters` (**snapshot** union branch).
- NPC: `finalizeNpcCharacterImport` → `POST /api/campaigns/:id/npcs`.

The sheet was **not** produced by `resolveCharacterBuild`. The API treats the POST
body like any other snapshot (standalone vs NPC rules above).

## Dispositions (policy decisions)

| Topic                                                  | Decision                                                                                                                                                                                      |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Server-owned identity and `vital`                      | **Keep.** API assigns ids, ownership, timestamps, and default vital; wire schemas omit those fields.                                                                                          |
| Structural Zod                                         | **Keep.** Import/NPC snapshots use `createCharacterInputSchema` / `createNpcRequestInputSchema`; builder paths use draft schemas then finalizer output Zod inside `finalizePcCharacterBuild`. |
| Server finalize for builder PC creates                 | **Keep.** Standalone and onboarding `new` persist finalizer output only.                                                                                                                      |
| Onboarding eligibility                                 | **Keep.** Campaign ruleset match, starting level, participation, and content-reference checks for new/existing PC assignment.                                                                 |
| Existing assignment                                    | **Keep eligibility only.** No second finalization; stored sheets lack draft choice state.                                                                                                     |
| Import / NPC / pre-change stored sheets                | **Snapshot trust unchanged** for mechanical validity — documented gaps.                                                                                                                       |
| Client-authored content ids inside import/NPC snapshot | **Store as sent** when Zod passes.                                                                                                                                                            |
| Client-derived numbers on import/NPC snapshot          | **Snapshot** — server does not recompute. Builder creates get finalizer-derived numbers.                                                                                                      |
| Multiclass                                             | **Unsupported.** Honest builder finalizers emit a single class row. A multiclass-shaped import snapshot could pass permissive Zod until explicitly restricted.                                |

## Deferred API follow-up (not implemented)

**Standalone PC and NPC create** do not run the same campaign content-reference
check as onboarding (`resolveCharacterContentEligibility` over
`buildCampaignContentEligibilityIndex`). Closing that gap is **not** part of the
server-finalize slice.

**Mechanical re-resolution of stored sheets on assignment** remains out of scope
(hit points, wealth, loadout recompute).

## Related modules

| Area                  | Location                                                                               |
| --------------------- | -------------------------------------------------------------------------------------- |
| Context assembly      | `packages/contracts/.../character-builder/context/resolve-build-context-from-patch.ts` |
| PC create route       | `apps/api/src/features/character/`                                                     |
| Onboarding completion | `apps/api/src/features/campaign/participation/character-assignment/`                   |
| Catalog loaders       | `apps/api/src/features/character/lib/load-*-character-build-catalog.lib.ts`            |
| Eligibility contracts | `packages/contracts/src/rpg/runtime/campaign-eligibility/`                             |
| Builder finalize      | `packages/contracts/src/rpg/runtime/character-builder/finalize/`                       |
| Import finalize       | `packages/contracts/src/character-import/finalize-character-import.ts`                 |

Automatic NPC resolution (pre-POST draft completion) →
[automatic-build-resolution.md](./automatic-build-resolution.md).
