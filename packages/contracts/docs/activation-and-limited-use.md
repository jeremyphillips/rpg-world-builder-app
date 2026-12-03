# Activation and limited use

Shared mechanics for how often an ability can be used and what triggers it. Consumers compose these primitives. They do not share one action container.

## Rest

`vocab/rest.ts` defines two rest kinds, `short` and `long`. `REST_KINDS` orders them from least to most complete. That order is code, not stored data.

`restMeetsRecovery` is the only check for whether a rest meets a recovery threshold. A long rest meets a short-rest threshold. Effects that happen when a specific rest finishes, such as a spell-list swap on a long rest, match that rest exactly and do not use `restMeetsRecovery`.

The spell mutation trigger key stays `longRest`. Its label is `REST_KIND_ENTRIES.long.label` (`Long Rest`).

## Limited use

`primitives/limited-use` is one union:

- `uses` — a fixed count or the proficiency bonus, plus a `minimumRest` threshold
- `recharge` — a d6 threshold from 2 through 6

An absent `limitedUse` means the ability has no limit of its own (at will). Recharge also recovers on a short rest via the constant `RECHARGE_REST_RECOVERY`. That recovery is not stored on the recharge object.

`describeLimitedUse` is the only interpreter. Notation and sentences are exhaustive tables. Adding a count kind, rest kind, or notation style is a compile error until every cell is filled. Recharge cannot be passed to `formatLimitedUseSentence`.

Spell grants store only the `uses` variant (`restLimitedUseSchema`). A grant sentence reads `formatLimitedUseSentence`. Trait and monster limited-use controls use `formatLimitedUseAuthoringHint` for recovery copy on form hints — not notation or facing prose.

## Character entitlements

A free-cast entitlement has one `source` from `grantDerivedSelectionSourceSchema`, so `grantRowId` is required. Entitlement identity is the spell id plus that source. Different grant rows are different pools.

## Trigger

`activationTriggerSchema` is authored eligibility prose: `{ text }`. A future machine-readable event can sit beside `text`.

Do **not** introduce `activation.circumstance` or a shared firing engine in this initiative. Trait and save timing reuses existing primitives only: `repeatSave.timing`, `effectEnd`, `traitTurnTimingSchema`, and host-specific presentation (for example Death Burst on death, Fear Aura at turn start). Freeform save traits use envelope targeting plus optional `details` for “when/who” prose — not a new activation vocabulary.

Spell casting time stores that object on `normal.trigger`. It is required when the unit is `reaction` and rejected for every other unit.

Custom reactions and reaction references store the same object. It is required when those rows are published. An authored trigger renders as `Trigger:` followed by `Response:`. On a spell reaction, that field is an additional condition and may be absent. Each referenced reaction spell keeps its own trigger. A parry does not store this object. Its trigger is generated.

## Monster actions

Existing monster kinds and the `spell` kind share one field set. Published and draft schemas differ only in how complete those fields must be. `limitedUse` on an entry is optional. Drafts keep a partial limit. An absent limit means at will.

A `spell` entry references canonical spell ids in `spells`. A limit on the entry is one shared pool. A limit on a spell is that spell's own pool. An entry cannot have both. Identical per-spell limits stay independent. Stat-block groups are derived. The Spellcasting frequency menu is authoring vocabulary over that same `limitedUse` object: At will leaves it unset, and 1–5/Day stores a fixed long-rest use. `castingAbility.shared` points at another spell entry in the same body that has its own ability. The section is the invoking economy. A spell whose casting time does not match that economy can be saved as a draft and is rejected on publish.

Spell prose is generated from that structure. Weapon attack lines stay derived. Special descriptions stay authored.

## Spell references

Persisted spell references are canonical content ids: `<rulesetId>:<slug>` for system spells and the Mongo id for homebrew. `spellReferenceSchema` is that string. `resolveSpellReference` is `spellsById.get(ref)` and nothing else. There is no slug match and no shape test that treats a colon as proof of an id.

Grants, class recommendations, monster `spells`, and character sheet rows all use that schema. `collectSpellReferenceIssues` reports `unknown_spell` whenever the catalog is ready, and `spell_not_referenceable` or `spell_catalog_unavailable` on publish. Campaign availability does not invalidate a reference. Deleting a spell that one of those records names is blocked. Rich-text `data-content-id` links are presentation only and are not part of this reference.

### Catalog scope and presentation (authoring)

Dashboard **`spellCatalogById`** is built from the full campaign spells list (system + homebrew), keyed by `spell.id`. Combobox options use `forReference()` and may omit draft spells from **new** selection; persisted ids still resolve from the map when present. **`unknown-spell`** not-found is allowed only after the catalog load state is `ready` — not while loading or on load error.

Lifecycle mapping, display copy, consumer matrix, and migration phases: [spell-reference-resolution.md](./spell-reference-resolution.md). Types and messages: `spell-catalog-context.ts`.

**Resolution** (definition exists?) is separate from **referenceability** (may newly reference?) and **validation** (legal on publish?). Resolved drafts display `spell.name`; eligibility problems use validation messages, not missing-reference labels.

## Grant rows

Every grant row has an id that is unique within its owning trait, feature, or heritage option. Authored ids are opaque `grt_<uuid>` values from `createGrantRowId`. Seed ids are explicit readable slugs and are never regenerated or reused. The API assigns a missing id before strict parsing. A stored id is kept when the grant kind stays the same. A readable seed-format id that is not already stored is rejected, as is reusing an id for a different kind.

Choice-set slots are `trait:<traitKey>:grant:<grant.id>` and `feature:<feature.id>:grant:<grant.id>`. A grant-derived character source requires `grantRowId`. Entitlements use one such source, so two grant rows that name the same spell are two pools.
