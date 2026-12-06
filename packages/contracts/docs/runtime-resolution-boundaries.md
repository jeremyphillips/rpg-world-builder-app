# Runtime resolution boundaries and naming

Guidance for splitting and naming resolution logic under `packages/contracts/src/rpg/runtime/`.
Use this when refactoring existing resolvers (equipment, spellcasting, proficiencies, …)
or adding new creature-like behavior.

**Reference implementations:** language proficiencies (original) and the
character-builder `resolvers/` directory refactor — each domain follows creature →
character → builder ChoiceSets → `assemble-*.ts` orchestration.

| Layer                 | Module                                                                        | Question it answers                                                              |
| --------------------- | ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Creature              | `runtime/creature/{domain}.ts`                                                | Given catalog data, what ids/options does this grant or choice source represent? |
| Character             | `runtime/character/{domain}.ts`                                               | What stored-sheet payload should rows have (merged, deduped)?                    |
| Builder orchestration | `runtime/character-builder/assembly/assemble-{domain}.ts`                     | How do grants + draft selections + sources become finalize rows?                 |
| Builder ChoiceSets    | `runtime/character-builder/resolvers/resolve-{scope}-{domain}-choice-sets.ts` | What must the player pick during creation?                                       |

See also [character-builder-resolvers.md](character-builder-resolvers.md) for the
choice-source registry catalog and [structure.md](structure.md) for package-layer
import rules.

---

## Mental model

Resolution is split by **who consumes the output**, not by where the rules live in
content JSON.

```text
catalog / vocab / content grants
        ↓
creature primitives     ← reusable across PC, NPC, monster
        ↓
character assembly      ← stored sheet shapes (PC + NPC today)
        ↓
character-builder       ← draft, ChoiceSets, validation, finalize orchestration

monster assembly        ← runtime/monster/; consumes creature primitives, not builder
```

Each layer answers a different question. If a function needs types or concepts
from a layer below it in this diagram, it is in the wrong module.

---

## Layer definitions

### `runtime/creature/`

**Audience:** Any creature-like runtime surface — PC, NPC, monster, summon, …

**Responsibilities:**

- Expand grants and choice-source shapes against catalog/vocabulary rows
- Dedupe, filter, and normalize ids or catalog items
- Domain primitives with no creation-flow or sheet-provenance opinions

**Must not import or reference:**

- `CharacterBuilderDraft`, `CharacterBuildContext`, `ChoiceSet`, `choiceSelections`
- `CharacterSelectionSource` / provenance assembly (unless a future creature layer
  defines its own neutral provenance — not today)
- Dashboard or API modules
- `runtime/character-builder/`

**Suggested modules:** one noun per file — `languages.ts`, `senses.ts`, `traits.ts`, `forms.ts`, `damage-resistances.ts`. `forms.ts` centrally resolves stable profile identity, true-form designation, eligible identities, alternate destinations, and effective sizes. Movement and speech overrides are not in that resolver yet.

**Exists today:** family modules under `creature/` (`ability/`, `combat/`, `equipment/`,
`proficiency/`, `save-dc/`, `stat-block-text/`, …) plus shared entry points on
`creature/index.ts`. Examples: `equipment/equipment-stack.ts`,
`proficiency/proficiencies.ts`, `combat/resolve-equipment-row-summary.ts`,
`equipment/equipment-inventory-unmodified-context.ts` (plain vs configured sibling
context for UI qualifiers), `ability/spell-dc.ts`, grant and trait preset helpers.

Loadout and inventory architecture (implemented vs future): [equipment-loadout.md](./equipment-loadout.md).

---

### `runtime/character/`

**Audience:** Stored character documents (`pc`, `npc` — same sheet shape).

**Responsibilities:**

- Assemble final character-facing payloads (`proficiencies`, `equipment`, …)
- Merge duplicate entries on the same key (e.g. language id with combined sources)
- Pure helpers that operate on character DTO shapes

**May import:** `runtime/creature/`, `rpg/content/`, `rpg/vocab/`, `rpg/campaign/`

**Must not import:** `runtime/character-builder/` draft or ChoiceSet semantics.

**Subfolders:**

| Subfolder                  | Owns                                                                     |
| -------------------------- | ------------------------------------------------------------------------ |
| `sheet/`                   | Constituent persisted sheet field schemas (`core`, `proficiencies`, …)   |
| `connections/`             | Character-side connection subdocuments                                   |
| `organization-membership/` | Character↔organization membership API, recommendations, member read DTOs |
| `summary/`                 | List/card/reference summary DTOs and formatting                          |
| `derive/`                  | Read-model math and derivation-input assembly                            |

**Root (`sheet.ts`, wire inputs, cross-slice modules):** compositor, create/patch
inputs, validation messages, shared provenance labeling.

**Subfolder `runtime/character/derive/`:** Read-model math from an **already built**
character (modifiers, AC, profile). `derive/sheet-derivation-input.ts` may import
`CharacterBuildCatalogIndex` from character-builder **only** for indexed-catalog
lookup when assembling derivation input from a persisted sheet — not draft semantics.

**Exists today:** `character/sheet/*`, `character/summary/*`, `character/derive/*`,
`character-builder/preview/builder-summary-parts.ts` (draft summary parts)

**Campaign participation:** bulk roster and overview capabilities live in
`rpg/campaign/character/` (`bulk-roster.ts`, `overview-capabilities.ts`).

---

### `runtime/facing/`

**Audience:** Structured rules documents and trait-facing composition for catalog
preview, published detail, and builder projection.

**Owns:** `FacingDocument` and block unions, `FacingReason` codes, heading notation,
`resolveTraitFacing` / `renderTraitFacingBlocksHtml`, and monster preset trait facing.

**May import:** `rpg/content/`, `rpg/primitives/identity/`, and shared runtime prose
helpers. Dashboard maps `FacingReason` to sentences in `facingReasonMessage` — see
[facing-guidance-audit.md](../../../apps/dashboard/docs/facing-guidance-audit.md).

Neutral effect-resolution **preview** formatters stay in `content/lib/resolution/preview/`;
this folder is document assembly and domain-facing resolution, not the envelope schema.

---

### `runtime/monster/`

**Audience:** Monster catalog stat blocks (`content/monster/index.ts`).

**Responsibilities:** Derive printed-style values from authored monster bodies — AC,
HP, saves, skills, passive Perception, attack lines, spellcasting DC and attack
bonus, reaction triggers, generated spell prose, form heading qualifiers, single-level
form-availability advisories, XP, and initiative. Policy
lives in [monster-stat-blocks.md](./monster-stat-blocks.md) and
[activation-and-limited-use.md](./activation-and-limited-use.md).

**May import:** `runtime/creature/` (shared math only).

**Must not import:** `runtime/character-builder/` or `runtime/character/`.

Do not fold monster-only behavior into `creature/` or `character/` preemptively.

---

### `runtime/character-builder/`

**Audience:** Interactive character creation only (standalone, campaign, future NPC
builder modes).

**Responsibilities:**

- Emit `ChoiceSet[]` for pending player decisions
- Read `draft.choiceSelections`
- Validate steps and orchestrate finalize / preview
- Attach `CharacterSelectionSource` provenance when writing character rows

**May import:** `runtime/creature/`, `runtime/character/`, builder-local types

**Must not own:** Reusable catalog/grant expansion that monsters will need — promote
to `creature/` first.

#### Builder sub-areas

| Area                   | Path pattern                                                  | Role                                                                              |
| ---------------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Catalog scope filter   | `resolve-available-content.ts` (builder root)                 | Filters catalog rows by creation rules; not a `ChoiceSourceResolver`              |
| ChoiceSet resolvers    | `resolvers/{domain}/resolve-*-choice-sets.ts`                 | Registry-facing; returns `ChoiceSet[]`                                            |
| Choice-source adapters | `resolvers/{domain}/resolve-{source}-{domain}-choices.ts`     | Thin `ChoiceSourceResolver` wrapper (may delegate to `*-choice-sets.ts`)          |
| Grant infrastructure   | `resolvers/grants/`, `runtime/creature/grants/occurrences.ts` | Active cohort (`collectActiveCharacterGrants`), choice projection (`active-grant-choice-sets.ts`), per-grant ChoiceSet mapping (`grant-choice-sets.ts`) |
| Registry               | `resolvers/registry/choice-sources.ts`                        | Ordered `CHOICE_SOURCE_RESOLVERS` list                                            |
| Finalize orchestration | `assembly/assemble-{domain}.ts`                               | Draft + context + resolved ChoiceSets → character rows with sources               |
| Aggregate assembly     | `assembly/assemble-{aggregate}.ts`                            | Composes multiple domains for preview/finalize (e.g. `assemble-proficiencies.ts`) |
| Validation             | `validate/` (`types`, step fields, choice-sets, orchestrator) | Step and choice-set validation by phase                                           |

#### Grant infrastructure (character-builder)

Production builder code **must not** walk raw `grantGroups` on content rows as the
primary grant authority. Use the active cohort pipeline instead.

| Module | Export | Role |
| ------ | ------ | ---- |
| `runtime/creature/grants/occurrences.ts` | `expandGrantOccurrences` | Expands authored assignments (traits, features, templates) into **occurrences** — one row per atomic grant with stable identity, unlock level, and provenance host. |
| `resolvers/grants/collect-active-character-grants.ts` | `collectActiveCharacterGrants` | Builds the **active grant cohort** for the current draft: eligible hosts, campaign/playable filters, class unlock axes, then occurrence expansion. |
| `resolvers/grants/active-grant-choice-sets.ts` | `resolveChoiceSetsFromActiveCohort`, `resolveActiveGrantChoiceSets` | Projects cohort occurrences into pending `ChoiceSet[]` (feat, language, proficiency pools, …). |
| `resolvers/grants/grant-choice-sets.ts` | `contentGrantToChoiceSets` | Maps a single atomic `ContentGrant` plus choice context to zero or more ChoiceSets. |

**Legacy / test-only:** `unlockedGrantChoiceSets`
(`unlocked-grant-choice-sets.ts`) walks **one** trait or feature row's
`grantGroups` in isolation. It remains exported for parity fixtures and
single-row tests; new production paths must use `collectActiveCharacterGrants`
and `resolveChoiceSetsFromActiveCohort`. See
[character-builder-resolvers.md](character-builder-resolvers.md).

**Occurrence vs entitlement vs application** (aligned with builder assembly
tests and finalize disposition policy):

| Stage | Meaning | Typical owner |
| ----- | ------- | ------------- |
| **Occurrence** | A single atomic grant instance in the active cohort (distinct rows stay distinct keys). | `expandGrantOccurrences`, `collectActiveCharacterGrants` |
| **Entitlement** | What the player may choose or what is granted without a choice (ChoiceSets, automatic grants). | `resolveChoiceSetsFromActiveCohort`, `contentGrantToChoiceSets`, domain `assemble-*` choice reads |
| **Application** | Sheet rows, inventory entries, or facing output written at finalize with provenance. | `assembly/assemble-{domain}.ts`, `runtime/character/` merge helpers |

Domain assemblers (`assemble-grant-proficiencies.ts`, `assemble-granted-spells.ts`,
`assemble-grant-equipment.ts`, …) consume the cohort or its ChoiceSet projections;
they do not re-implement occurrence expansion.

Extension walkthroughs for new grant kinds and traits →
[mechanics-extension-walkthroughs.md](./mechanics-extension-walkthroughs.md).

---

## Dependency direction (strict)

```text
runtime/creature/*
  → content, vocab, primitives, campaign (as needed)
  → never character-builder, never character (unless later shared types move up)

runtime/character/*
  → may import creature
  → must not import character-builder draft / ChoiceSet semantics
  → derive/sheet-derivation-input.ts may import CharacterBuildCatalogIndex only

runtime/monster/*
  → may import creature
  → never character-builder

runtime/character-builder/*
  → may import creature + character
  → orchestrates both; does not duplicate creature primitives
```

If `runtime/character/` needs a builder type, stop — extract the primitive or
assembly step.

---

## Filename conventions

### Rules

1. **Prefer domain nouns in `creature/` and `character/`** — the folder provides
   context; filenames are `{domain}.ts`, not `resolve-{domain}.ts`.
2. **Require verb phrases in `character-builder/resolvers/`** — resolvers are
   actions; filenames start with `resolve-` or `assemble-` (orchestration stays at
   builder root).
3. **Suffix `choice-sets`** when the primary export returns `ChoiceSet[]`.
4. **Suffix `-resolution`** is deprecated for new code — split into `resolve-*-choice-sets.ts`
   - `assemble-*.ts` instead.
5. **No broad names** — `resolve-languages.ts` is ambiguous (creature? character?
   builder? monster?). Use explicit scope: `resolve-language-choice-sets.ts`,
   `creature/languages.ts`, `character/languages.ts`.
6. **Nest tests:** `{name}.test.ts` under owner-local `__tests__/` (same directory
   as the production module — no parallel test mirror trees). Shared fixtures live
   under `__tests__/fixtures/`.
7. **Avoid barrel re-exports** that hide the real module — delete or replace old
   paths during refactors; do not leave `resolve-languages.ts` as a vague facade.

### Filename patterns

| Pattern                                   | Location                       | Example                                                     |
| ----------------------------------------- | ------------------------------ | ----------------------------------------------------------- |
| `{domain}.ts`                             | `runtime/creature/`            | `languages.ts`                                              |
| `{domain}.ts`                             | `runtime/character/sheet/`     | `proficiencies.ts`, `equipment-inventory.ts`                |
| `{aspect}.ts`                             | `runtime/character/derive/`    | `armor-class.ts`, `profile.ts`, `sheet-derivation-input.ts` |
| `resolve-{scope}-{domain}-choice-sets.ts` | `character-builder/resolvers/` | `resolve-language-choice-sets.ts`                           |
| `resolve-{scope}-{domain}-choices.ts`     | `character-builder/resolvers/` | Thin adapter only; **migrate** impl to `*-choice-sets.ts`   |
| `assemble-{domain}.ts`                    | `character-builder/assembly/`  | `assemble-language-proficiencies.ts`                        |
| `assemble-{aggregate}.ts`                 | `character-builder/assembly/`  | `assemble-proficiencies.ts`                                 |
| `{domain}-pool-options.ts`                | `character-builder/resolvers/` | Shared option builders (no `ChoiceSet` id); keep small      |

### `scope` segment (builder ChoiceSet files)

Use the **source** of the choice, matching `ChoiceSet.sourceType` / `buildChoiceSetId`:

| Scope          | When                                        |
| -------------- | ------------------------------------------- |
| `ruleset`      | Campaign / ruleset character-creation rules |
| `class`        | `class.characterCreation`                   |
| `species`      | Species / heritage / trait grants           |
| `feature`      | Class feature grants                        |
| `spellcasting` | Class spell lists                           |

Examples: `resolve-class-skill-choice-sets.ts`, `resolve-ruleset-language-choices.ts`
(adapter) → `resolve-language-choice-sets.ts` (implementation).

---

## Function naming conventions

### Verb prefixes (strict)

| Prefix                      | Meaning                                                                              | Allowed layers                                           | Returns                              |
| --------------------------- | ------------------------------------------------------------------------------------ | -------------------------------------------------------- | ------------------------------------ |
| `resolve`                   | Expand rules, grants, or catalog into ids, options, profiles, or intermediate shapes | creature, character-builder, character/derive (formulas) | ids, catalog rows, options, numbers  |
| `assemble`                  | Combine multiple contributions into a storage or finalize payload                    | character, character-builder (orchestration)             | character DTO slices, inventory rows |
| `derive`                    | Compute read-model fields from a built character                                     | `character/derive/` only                                 | preview/profile stats                |
| `dedupe`, `merge`, `expand` | Small pure collection helpers                                                        | creature (preferred), character                          | arrays, maps                         |
| `build`                     | Construct builder artifacts with deterministic ids                                   | character-builder                                        | `ChoiceSet.id`, storage keys         |
| `read`, `get`, `is`, `has`  | Accessors and predicates                                                             | any                                                      | scalar / boolean                     |

### Do not

- Use `resolve` for finalize orchestration that writes provenance — use `assemble*Entries`
  or `assembleCharacter*` in the builder layer.
- Use `assemble` in `creature/` — creature outputs ids or catalog rows, not sheet rows.
- Export `deriveCharacterLanguages` from builder — derivation of stored shape belongs in
  `character/`; builder only orchestrates sources.

### Function shape patterns

```ts
// Creature — catalog in, ids or rows out; args object when >1 parameter
resolveLanguageIdsFromGrantSet(args: {
  grantSet?: LanguageProficiencyGrantSet
  languages: readonly CreatureLanguageOption[]
}): string[]

// Character — no builder types
assembleLanguageProficiencyIds(args: {
  grantedIds?: readonly string[]
  selectedIds?: readonly string[]
}): LanguageProficiencyGrantSet

// Builder ChoiceSets — draft + context; may ignore draft when only rules-driven
resolveLanguageChoiceSets(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
): ChoiceSet[]

// Builder finalize orchestration — explicit inputs, character slice out
assembleLanguageProficiencyEntries(
  draft: CharacterBuilderDraft,
  context: CharacterLanguageAssemblyContext,
  languages: readonly LanguageSeedOption[],
  choiceSets: readonly ChoiceSet[],
): CharacterProficiencies['languages']
```

### Type naming

| Pattern                            | Example                                                                                                  |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `Creature{Domain}Option`           | `CreatureLanguageOption`                                                                                 |
| `DerivedCharacter{Domain}`         | `DerivedCharacterLanguages` (summary; optional)                                                          |
| `Character{Domain}AssemblyContext` | `Pick<CharacterBuildContext, 'rulesetId' \| 'characterCreationRules'>` in **builder** orchestration only |
| `Resolved{Domain}{Thing}`          | Intermediate builder shapes when needed                                                                  |

---

## Orchestration flow (finalize)

Finalization must follow this order per domain:

```text
1. Resolve automatic grants        (creature primitives)
2. Read ChoiceSet selections       (builder draft)
3. Assemble character payload      (character assembly — ids / rows)
4. Attach provenance               (builder orchestration — CharacterSelectionSource)
5. Write to character.{domain}     (never parallel deprecated top-level fields)
```

Languages today: steps 1–5 live in `assembly/assemble-language-proficiencies.ts`, which calls
`creature/languages` + `character/languages` and is invoked from `assembly/assemble-proficiencies.ts`.

---

## ChoiceSet resolver contract

Registered resolvers use `ChoiceSourceResolver`:

```ts
(draft, context, catalogIndex) => ChoiceSet[]
```

Conventions:

- **Registry adapters** stay thin — delegate to `resolve*ChoiceSets` in a `*-choice-sets.ts` file.
- **First-choice-only (MVP):** only `choices[0]` (or first meaningful choice) when
  multi-package UI does not exist. Comment at the call site:

  ```ts
  // MVP authoring/rendering supports only the first choice package.
  // Additional packages are intentionally ignored until multi-package UI exists.
  ```

- **Deterministic ids:** `buildChoiceSetId(sourceType, sourceId, choiceId)` — do not invent a parallel id format.
- **Options from catalog** — never hardcode vocabulary lists (e.g. Standard Languages) in resolvers.

---

## `derive/` vs `assemble/` vs `resolve/`

| Concern                                         | Layer               | Verb                                 | Example           |
| ----------------------------------------------- | ------------------- | ------------------------------------ | ----------------- |
| Hit die + CON → level-1 HP                      | `character/derive`  | `resolveLevelOneMaxHp`               | Formula on scores |
| Ability scores → skill modifiers                | `character/derive`  | `deriveSkillModifiers`               | Read-model        |
| Grant set + catalog → language ids              | `creature`          | `resolveLanguageIdsFromGrantSet`     | Grant expansion   |
| Granted + selected ids → proficiency items      | `character`         | `assembleLanguageProficiencyIds`     | Sheet slice       |
| Rules + catalog → ChoiceSet options             | `character-builder` | `resolveLanguageChoiceSets`          | Player choices    |
| Draft + ChoiceSets → proficiency rows + sources | `character-builder` | `assembleLanguageProficiencyEntries` | Finalize          |

---

## Agent refactor checklist

When cleaning up an existing resolution file:

1. **Name the question** each exported function answers (creature / character / builder).
2. **List forbidden imports** for that layer; move code that violates them.
3. **Split mixed files** — e.g. `spellcasting-resolution.ts` combines choice-set
   builders and finalize assembly; target state:
   - Creature-style pool expansion → `creature/{domain}.ts`
   - Character inventory rows → `character/{domain}.ts`
   - ChoiceSets → `resolve-{scope}-{domain}-choice-sets.ts`
   - Finalize orchestration → `assemble-{domain}.ts` (builder root)
4. **Rename** to filename conventions above; update `choice-sources.ts` and barrels.
5. **Move tests** with the code — one test file per layer module.
6. **Delete** old broad modules; avoid permanent re-export barrels.
7. **Run** focused Vitest paths for touched modules; add `pnpm typecheck:affected` or
   `pnpm test:affected` when shared contracts warrant the wider graph.

### Promotion criteria (builder → creature)

Move logic from `character-builder/` to `creature/` when **any** of these hold:

- Monsters or NPCs will need the same grant/category expansion
- The function only needs catalog rows + grant/choice shapes
- The function does not mention `draft`, `ChoiceSet`, or `CharacterSelectionSource`

### Promotion criteria (builder → character)

Move logic to `character/` when:

- Output is a stored character sub-shape (`proficiencies`, `equipment`, `spells`, …)
- Merge/dedupe rules are the same at finalize and (future) direct API edit
- No `ChoiceSet` or step validation is required

---

## Known inconsistencies (cleanup backlog)

Track refactors against this doc. Not exhaustive — update as files move.

**Character-builder `resolvers/` refactor:** complete. Domains use `resolve-*-choice-sets.ts`

- thin `resolve-*-choices.ts` adapters; finalize orchestration lives in `assemble-*.ts`;
  creature primitives in `runtime/creature/`.

| Current module              | Issue                                              | Disposition                                               |
| --------------------------- | -------------------------------------------------- | --------------------------------------------------------- |
| `character/derive/index.ts` | Mixes `resolve*` and `derive*`                     | Acceptable within derive; do not add grant expansion here |
| `creature/proficiencies.ts` | Exists. Expands grant pools for creature surfaces. | Keep. Do not treat the file as missing.                   |

---

## Tests per layer

| Layer                 | Assert                                                                                               |
| --------------------- | ---------------------------------------------------------------------------------------------------- |
| Creature              | Explicit ids, category expansion, combined `from` + categories, dedupe, unknown category/id handling |
| Character             | Merged ids/rows, dedupe across grant + selection, no builder imports in module                       |
| Builder ChoiceSets    | Empty when no rules / `choose <= 0`, first package only, deterministic ids, catalog-driven options   |
| Builder orchestration | Finalize writes correct character slice with sources; no deprecated top-level fields                 |

---

## Quick decision tree

```text
Does it need CharacterBuilderDraft or ChoiceSet?
  yes → character-builder
  no ↓

Does it produce a stored character document slice?
  yes → character
  no ↓

Will monsters/NPCs need the same logic?
  yes → creature
  no ↓

Is it only used during creation?
  yes → character-builder (orchestration)
  no → creature or character (reconsider the design)
```

---

## Related docs

- [structure.md](structure.md) — package layers and ESLint boundary enforcement
- [character-builder-resolvers.md](character-builder-resolvers.md) — choice-source registry inventory
- [mechanics-extension-walkthroughs.md](mechanics-extension-walkthroughs.md) — owner-scoped extension checklists
- Language refactor plan — `.cursor/plans/language_proficiency_refactor_cb5ebbba.plan.md`
