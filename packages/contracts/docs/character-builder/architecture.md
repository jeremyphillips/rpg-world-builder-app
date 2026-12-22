# Character builder architecture

Mechanical layering for concentration-mode PC and NPC builds: what is editable,
what is derived, and how draft mutations are routed. Dashboard session orchestration
and API trust boundaries are documented separately — see
[dashboard character builder](../../../../apps/dashboard/docs/character-builder.md#host-contract)
and [persistence-trust.md](./persistence-trust.md).

## Three layers

```text
CharacterBuilderDraft (editable)
        │
        ▼
resolveCharacterBuild(draft, context)
        │
        ▼
CharacterBuildResolution (derived, read-only)
        │
        ├── choices: ChoiceSet[] + ChoiceSetStatus[]
        └── loadout: assembled proficiencies, spells, equipment, …
```

| Layer                    | Storage                                                                                                               | Mutability                                                                | Role                                                                                         |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| **Draft**                | `CharacterBuilderDraft` — Zod schema in `draft/draft.ts`; dashboard copy in a scoped Zustand store (`sessionStorage`) | Editable only through controlled mutation helpers                         | Player intent: ids, choice selections, equipment rows, navigation, identity                  |
| **Resolution**           | `CharacterBuildResolution` — product of `resolveCharacterBuild`                                                       | Never persisted; recomputed whenever the draft or catalog context changes | Single mechanical truth for preview, step readiness, prune, validation, advisories, finalize |
| **Session orchestrator** | React state in `useBuilderSession` (dashboard only)                                                                   | Pure lifecycle (`decideBuilderSession`) plus edit routing                 | Sole writer to the persisted draft store; gates edits by phase; owns submit/clear            |

`CharacterBuildResolution` holds references to the same `draft` and `context` instances
passed into `resolveCharacterBuild` — it is not a second editable draft. When the catalog
is not fully indexed, resolution returns `catalog: 'unavailable'` and downstream choice /
loadout branches stay unavailable until the host marks the catalog ready.

**ChoiceSets** are always derived (`resolveAvailableChoices`); they are never stored on
the draft. Selections live in `draft.choiceSelections`, keyed by deterministic ChoiceSet ids
(`buildChoiceSetId`).

## Draft mutation paths

All graph-owned keys must go through graph change APIs. Direct patches to those keys are
stripped by `applyBuilderFieldPatch`.

### Field patch allowlist

`applyBuilderFieldPatch` merges only:

- `identity`
- `abilities`
- `relationshipEdges`
- `npcTemplateId`
- `currentStepId`
- `touchedStepIds`

**Ignored** (even if present on a patch object): `class`, `species`, `choiceSelections`,
`equipment`, and every other draft key not listed above.

Dashboard step UI should call session actions (`applyFieldPatch`, `applyChoiceSelection`,
`applyGraphChange`, equipment intents) rather than calling contracts helpers against store
state directly.

### Graph transitions

`BuilderGraphChange` is a closed union applied by `applyBuilderGraphChange`:

| Change        | Draft effect                                                                 |
| ------------- | ---------------------------------------------------------------------------- |
| `setSpecies`  | Changes species and clears both heritage projections                                |
| `setHeritage` | Sets or clears `species.heritageId` and its active choice entry together     |
| `setClass`    | Sets `class.classId`; reconciles starting equipment for the class transition |
| `setSubclass` | Sets or clears the optional subclass after checking availability |
| `setLevel`    | Sets `class.level` via `sanitizeClassForLevel`                               |

Pipeline per change:

1. Apply structural edit.
2. Optionally reconcile equipment (class changes).
3. Loop: `resolveCharacterBuild` → `pruneSelectionsFromResolution` until stable or cap hit.
4. Commit direct dependent edits immediately unless additional player decisions are lost.
   Propose one confirmation for implicit child loss, explicit equipment resets or pruned
   player selections. Automatic grants alone do not warrant confirmation.

`heritageChoiceKey` identifies the singular projection. A supplied field and choice must
agree on one playable option. Field-only, array-only, conflicting, foreign and inaccessible
selections cannot grant benefits or finalize. Clearing removes the old projection even if
the choice set disappeared. A group with `choose > 1` is unsupported and omission remains valid.

`confirmBuilderGraphProposal` commits only when `baseDraft` and `context` still match the
proposal — otherwise the proposal is discarded.

Choice selections and equipment inventory mutations are separate code paths
(`withChoiceSetSelections`, equipment step actions) but still commit through the same
session → `commitDraft` pipeline.

## ChoiceSetStatus and completion modes

`resolveChoiceSetStatus` (and `resolveChoiceSetStatuses` on a draft) combine catalog
ChoiceSet metadata with stored selections.

`ChoiceSetCompletionMode` (`resolution/choice-set-status.ts`):

| Mode           | Quota behavior                                                                                                                         |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `optional`     | Effective minimum is 0; invalid or stale ids still block when selected                                                                 |
| `strict`       | Authored `min` must be met; short or empty pools do not relax                                                                          |
| `pool_relaxed` | Effective minimum is `min(min, eligibleCount)`; empty pool completes with `relaxedBecause: 'empty_pool'`; short pool uses `short_pool` |

Default completion when `choiceSet.completion` is omitted: `required ? 'strict' : 'optional'`
(`resolveChoiceSetCompletion` in `choice-set.ts`).

`ChoiceSetStatus` exposes eligibility partitions (`validSelectedIds`, `staleIds`,
`duplicateIds`), quota facts (`quotaMet`, `blocking`, `remainingCount`), and relaxation
metadata for copy and step readiness.

## Resolution consumers

`resolveCharacterBuild` is the hub for:

- Preview and summary parts (`preview/`)
- Step readiness (`readiness/`, equipment/spells/proficiency resolver readiness)
- `validateCharacterBuild` / choice-set validators
- Prune helpers (`prune-selections-from-resolution`, `prune-invalid-builder-selections`)
- Finalize (`finalize/`) — honest writers run finalize then POST; see
  [persistence-trust.md](./persistence-trust.md)

Automatic NPC completion (`resolveAutomaticNpcBuild`) outputs a normal draft that enters
the same resolution and finalize path — see
[automatic-build-resolution.md](./automatic-build-resolution.md).

## Public exports and boundaries

### Root barrel (`@rpg/contracts`)

Runtime builder orchestration lives under `src/rpg/runtime/character-builder/` and is
re-exported from the root package barrel, including:

- Draft schema, scope, and storage helpers (`draft/*`)
- `resolveCharacterBuild`, `CharacterBuildResolution`, `resolutionChoiceSets`, choice-set status types
- `applyBuilderFieldPatch`, `applyBuilderGraphChange`, `BuilderGraphChange`, graph proposals
- Finalize, validation, resolvers, equipment/spells/proficiency modules used by the dashboard

Import these from `@rpg/contracts` unless you need the wire leaf (below).

### Wire leaf (`@rpg/contracts/rpg/character-builder`)

Serializable identifiers and transport-safe shapes that cross feature boundaries without
executing builder logic:

- `CharacterBuilderStepId`, `CHARACTER_BUILDER_STEP_IDS`
- `CharacterBuildValidationIssue`
- `CharacterBuildAcquisition` (builder entry discriminant)
- Build advisories and `resolveCharacterBuildStepForIssuePath`

**Not** re-exported on the root barrel — use the subpath so ownership stays visible.
Orchestration, validation functions, and draft mutation stay in `rpg/runtime/character-builder/`.
Policy detail → [structure.md](../structure.md#rpgcharacter-builder-dependency-leaf).

### Character acquisition vs builder acquisition

`rpg/runtime/character-acquisition/` owns channel/kind/surface/rules-scope axes shared
across import and build flows. `rpg/character-builder/acquisition.ts` is only the builder
entry wire shape inside `CharacterBuildContext` — different module, different import path.

## Related docs

| Topic                                | Doc                                                                                        |
| ------------------------------------ | ------------------------------------------------------------------------------------------ |
| API trust and finalize → POST        | [persistence-trust.md](./persistence-trust.md)                                             |
| Resolver catalog                     | [character-builder-resolvers.md](../character-builder-resolvers.md)                        |
| Automatic / Quick NPC                | [automatic-build-resolution.md](./automatic-build-resolution.md)                           |
| Dashboard host props and routes      | [character-builder.md](../../../../apps/dashboard/docs/character-builder.md#host-contract) |
| Entry surfaces and acquisition kinds | [character-acquisition.md](../../../../apps/dashboard/docs/character-acquisition.md)       |
| Package layout                       | [structure.md](../structure.md)                                                            |
