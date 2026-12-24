# Adding a New Content Type

This guide covers the end-to-end steps for adding a fully wired catalog content type to RPG World Builder. The pattern is contracts-first: the Zod schema is the single source of truth, and every layer derives from it.

**Reference implementations**: `classes` (full Mongoose homebrew/patch support), `skill-proficiencies` (patch support via shared factory, homebrew deferred), and `species` (embedded heritage choices for lineages/ancestries, atomic `grantGroups` on traits).

---

For a new type, run `pnpm content-types:audit <key>`, then read this admission
section, [Layer overview](#layer-overview), the schema and test rules in the
[checklist](#step-by-step-checklist), and
[Catalog content-type terms](#catalog-content-type-terms-content_type_terms).
Open subclass, spellcasting, class-feature, spell, or skill chapters when editing that domain.

## When to add a new content type

Add a new content type when the domain entity:

- Is a catalogued, reusable reference entity (not a campaign-specific record).
- Has its own overview page (list) and detail page in the dashboard.
- Can be customized per-campaign via patches or homebrew (even if that isn't built yet).

If the entity is always embedded inside another (e.g. class features, spell components), model it as a nested schema on the parent type instead.

When sub-choices are small, fixed sets owned by one catalog record (lineages, ancestries), embed them as optional **heritage** on the parent body rather than a separate content type. See `content/species/` — `{ id, name, description?, options }` where `name` carries lineage/ancestry wording (e.g. "Draconic Ancestry", "Elven Lineage") and `options` are `contentTraitSchema` rows with optional `grantGroups`.

**Not a content type:** starting wealth (higher-level character creation tier tables) lives in `rpg/campaign/rules/starting-wealth.ts` and is patched via `CampaignRulesetPatch.characterCreation.startingWealth` — not the content API registry. SRD defaults ship from `@rpg/catalog/starting-wealth`.

**Not a content type:** standard XP progression thresholds live in `rpg/campaign/rules/xp-progression.ts` and are patched via `CampaignRulesetPatch.characterCreation.progression.xpThresholds` — not the content API registry. SRD defaults ship from `@rpg/catalog/xp-progressions`.

**Duplication:** manager-only copy workflow for registered API content types — see [apps/api/docs/content-duplication.md](../apps/api/docs/content-duplication.md). Declare `canDuplicate`, `nestedIdRegeneration`, and `provenanceEntryHosts` in `CONTENT_TYPE_CAPABILITIES`. Bibliographic lineage is [content provenance](../packages/contracts/docs/content-provenance.md).

---

## Content traits (`custom` vs `grant`)

Species traits and heritage options share `contentTraitSchema` — a discriminated union on `kind`:

| Kind       | Stored fields                                                         | Rendering                                                                                                    |
| ---------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `custom`   | `name`, optional `description`, optional `grantGroups`                | Use stored prose; grant groups supplement mechanics                                                          |
| `grant`    | `grantGroups` (required), optional `nameOverride`, optional `details` | Facing via `resolveTraitFacingParts(trait, host)` and `renderTraitFacingBodyHtml()` in `@rpg/contracts`      |
| `template` | `templateId`, optional `config`, optional `details`                   | Registry-backed mechanics via `resolveCreatureTraitGrants()`; passive species senses use `sense-*` templates |

**Class features** are a discriminated union on `kind`: `custom`, `asi`, `spellcasting`, and
`subclass-choice`. Subclass `features[]` rows are **`custom` only**. Progression UI requires a
stored feature name on kinds that carry `name`; subclass milestones may omit `name` when it matches
the derived `<Class> Subclass` title.

**Subclass choice milestones** use `kind: 'subclass-choice'` (stable id such as `{slug}-subclass`).
The feature level is the source of truth for when subclass authoring
and default subclass feature levels unlock; there is no top-level `subclassChoiceLevel` field on
the class body.

Grant-only traits must pass `isGrantGroupsEligible()` — exactly one default group containing exactly one sense, resistance, walk speed override, or language grant. On **publish**, species traits must not be a stored-only sense grant; passive senses use `sense-*` templates (`sense-darkvision`, etc.). Hybrids (Drow: senses + spells), named heritage options (Dragonborn ancestry), and supplemental rules stay `custom`.

- **Render** trait lists with `resolveTraitFacingParts(trait, host)` and `renderTraitFacingBodyHtml()` (rules prose once, then optional `details`).
- **Preview** player-facing trait copy with dashboard `resolveTraitPersistedFacing(trait, host)` / draft adapters — never duplicate `details` outside the composer. Persisted calls must pass an explicit `TraitFacingHost` (`species` or `monster`); there is no implicit species default.
- Legacy `descriptionOverride` on parsed records is stripped (not migrated to `details`).
- **Compact sense stat rows** (species traits tab and monster Creature Details) use `formatCreatureSensesCompactList()` / `formatCreatureSenseCompactLine()` from `@rpg/contracts`.
- **Aggregate** mechanics (e.g. species stat-row senses) with `resolveCreatureTraitGrants()` and `resolveCreatureSenses()` — not derived prose alone.
- **Vocab** (`SENSE_ENTRIES`, `DAMAGE_TYPE_ENTRIES`, etc.) holds reference definitions; grant traits omit redundant catalog copy when SRD player-facing wording is derivable.

Legacy records without `kind` normalize to `custom` on parse (`normalizeContentTrait`). The species authoring form keeps `kind` as hidden form state: new traits and heritage options default to `custom`; existing `grant` traits keep a derived editor. The dashboard does not expose a kind selector.

### Extending trait and grant capabilities

- When admitting a trait template on a host, declare its configurable, fieldless,
  or unsupported policy in the [template field assembler](../apps/dashboard/src/features/content/lib/creature-traits/creature-trait-template-field-assembler.ts).
  Update the [assembly tests](../apps/dashboard/src/features/content/lib/creature-traits/creature-trait-template-field-assembler.test.ts)
  for both hosts, including the missing-contributor case when configurable.
- When adding a grant kind, declare its authoring, compact summary, published
  display, and runtime participation in [trait facing resolvers](../packages/contracts/src/rpg/runtime/facing/resolve-trait-facing.ts).
  Exercise supported behavior in the [authoring](../apps/dashboard/src/features/content/lib/forms/grants/grant-form-helpers.test.ts)
  and [display](../apps/dashboard/src/features/content/lib/forms/grants/grant-display.test.ts) tests.

### `featChoice` atomic grants

Class features, subclass features, and species traits that grant a feat choice store a
`{ kind: "featChoice", ... }` grant inside `grantGroups` on the **source** record
(Fighting Style, Epic Boon, Human Versatile). **ASI milestones** use `kind: 'asi'`; the builder
reads a projected feat choice via `resolveClassFeatureGrantGroups` (grant id `general-feat`).
The character builder filters feats by `category`; granted feats do not need a matching
`prerequisite` on the feat record.

| Field                | Meaning                                                                 |
| -------------------- | ----------------------------------------------------------------------- |
| `category`           | Feat category pool (`origin`, `general`, `fighting-style`, `epic-boon`) |
| `choose`             | Number of feats the player picks (default 1)                            |
| `allowAnyQualifying` | Epic Boon or ASI (`general`): category feats **or** any qualifying feat |
| `replaceable`        | Fighter Fighting Style: may replace on later class levels               |
| `recommendedFeatIds` | Feat slugs surfaced as recommendations (not duplicated in HTML prose)   |

**Ability Score Improvements** are modeled as class features (`ability-score-improvement-{level}`)
with a `featChoice` grant (`category: general`, `allowAnyQualifying: true`,
`recommendedFeatIds: ["ability-score-improvement"]`). The class editor keeps an ASI level
picker for convenience; on save it generates/replaces those feature rows — there is no
top-level `asiLevels` field on the class body.

Every grant row has an `id`, unique across all groups of its owner (trait, feature, or heritage option).

- **Seeds** use an explicit readable slug (`darkvision`, `fighting-style-feat`). Assign it once. Never regenerate it, and never give a deleted id to a different grant.
- **Authored rows** use an opaque `grt_<uuid>`. The dashboard allocates one when a row is added. The API allocates one before strict parsing when a write arrives without an id. Opaque ids are never reused. A stored id keeps its grant kind; a different kind needs a new id.

Example (Fighter Fighting Style):

```json
"grantGroups": [
  {
    "grants": [
      {
        "id": "fighting-style-feat",
        "kind": "featChoice",
        "category": "fighting-style",
        "choose": 1,
        "replaceable": true,
        "recommendedFeatIds": ["defense"]
      }
    ]
  }
]
```

Example (ASI at level 4):

```json
{
  "id": "ability-score-improvement-4",
  "name": "Ability Score Improvement",
  "level": 4,
  "grantGroups": [
    {
      "grants": [
        {
          "id": "general-feat",
          "kind": "featChoice",
          "category": "general",
          "choose": 1,
          "allowAnyQualifying": true,
          "recommendedFeatIds": ["ability-score-improvement"]
        }
      ]
    }
  ]
}
```

Paladin/Ranger Blessed Warrior and Druidic Warrior alternatives stay in feature
`description` prose — they are not feat grants.

---

## Requirement expressions

Composable eligibility trees (`RequirementExpression` in
`packages/contracts/src/rpg/content/feat/requirement-expression.ts`) model prerequisites
and similar rules as explicit **AND** / **OR** structure. Feats are the first
consumer; the same module will back invocations, multiclass rules, and the
character builder.

| Node                                           | Meaning                                       |
| ---------------------------------------------- | --------------------------------------------- |
| `{ kind: "all", requirements: [...] }`         | **AND** — every child must be satisfied       |
| `{ kind: "any", requirements: [...] }`         | **OR** — at least one child must be satisfied |
| `{ kind: "minLevel", level: N }`               | Character level ≥ N                           |
| `{ kind: "abilityMinimum", ability, minimum }` | Ability score ≥ minimum                       |
| `{ kind: "classLevel", classSlug, minimum? }`  | ≥ `minimum` levels in class (default 1)       |
| `{ kind: "feature", featureId }`               | Has a class feature with this nested id       |
| `{ kind: "spellcasting" }`                     | Has an active spellcasting block              |

Rules:

- A **single leaf** is valid at the root (no forced `all` wrapper).
- Compositors require at least one child.
- Nesting is unlimited (recursive Zod schema via `z.lazy()`).
- Display prose comes from `formatRequirementExpression()` in `@rpg/contracts`
  — do not duplicate prerequisite strings on catalog records.

**Equipment ability minimums are not expressions.** Armor stores a flat
`abilityScoreRequirements` map (`{ str: 15 }`, an AND of minimums) in
`rpg/content/lib/ability-score-requirements.ts`. `resolveUnmetAbilityScoreRequirements`
compares that map to known scores, skipping any ability without a score. It is the comparator
a future feat `abilityMinimum` evaluator can share. The map drives the picker warning
(`Requires STR 15`) and the `equipment_ability_score_requirement_unmet` advisory. It replaces
the old `strengthRequirement` field.

**Example (Grappler):** `Level 4+` AND (`Strength 13+` OR `Dexterity 13+`):

```json
{
  "kind": "all",
  "requirements": [
    { "kind": "minLevel", "level": 4 },
    {
      "kind": "any",
      "requirements": [
        { "kind": "abilityMinimum", "ability": "str", "minimum": 13 },
        { "kind": "abilityMinimum", "ability": "dex", "minimum": 13 }
      ]
    }
  ]
}
```

### Prerequisite editor (v1)

Dashboard feat authoring uses a **sentence-builder** editor instead of a fixed
pattern picker. A live preview at the top summarizes requirements in player-facing
prose; below it, **condition sets** (internally `groups`) hold horizontal
**condition** rows (internally `requirements`) with visible AND/OR connector chips.
Shared serialization lives in
`apps/dashboard/src/features/content/feats/lib/requirement-editor-form.ts`; the UI is
`RequirementEditor` in
`apps/dashboard/src/features/content/feats/components/requirement-editor.tsx`,
wired into `feat-form-def.ts` via a `kind: 'slot'` form field.

**User-facing terminology:**

| UI label       | Internal form field | Notes                                   |
| -------------- | ------------------- | --------------------------------------- |
| Condition set  | `groups[]`          | Bordered card; sibling sets combine AND |
| Condition      | `requirements[]`    | Sentence row per leaf type              |
| Match rule     | `kind`              | Radio: all required vs any one          |
| AND / OR chips | —                   | Decorative; derived from set `kind`     |

**UI constraints (v1):**

| Rule                                                  | Rationale                                        |
| ----------------------------------------------------- | ------------------------------------------------ |
| Top-level sibling condition sets combine with **AND** | Matches SRD feats; no top-level OR toggle yet    |
| Sets contain **leaves only** (no nested groups)       | Grappler's OR block is a sibling set, not nested |
| Three leaf types in the editor                        | `minLevel`, `abilityMinimum`, `spellcasting`     |
| Canonical serialization on save                       | Stable storage + live preview                    |
| Sentence rows are presentation-only                   | Normalization table below unchanged on save      |

**Normalization (editor → stored tree):**

| Editor state                     | Stored `RequirementExpression`                     |
| -------------------------------- | -------------------------------------------------- |
| Empty / no condition sets        | `prerequisite: undefined`                          |
| One all-match set, one condition | Bare leaf at root                                  |
| One all-match set, 2+ conditions | `{ kind: "all", requirements: [...] }`             |
| One any-match set                | `{ kind: "any", requirements: [...] }`             |
| Multiple top-level sets          | `{ kind: "all", requirements: [set1, set2, ...] }` |

Inverse mapping (`requirementExpressionToEditor`): each root `all` child becomes
either condition rows in an all-match set or an any-match set (when the child is
`any`). A single root leaf becomes one all-match set with one row.

**Leaf capability matrix:**

| Leaf             | Schema | `formatRequirementExpression` | Form editor | Evaluator |
| ---------------- | ------ | ----------------------------- | ----------- | --------- |
| `minLevel`       | yes    | yes                           | yes         | —         |
| `abilityMinimum` | yes    | yes                           | yes         | —         |
| `spellcasting`   | yes    | yes                           | yes         | —         |
| `feature`        | yes    | yes                           | no          | —         |
| `classLevel`     | yes    | yes                           | —           | —         |

The `feature` leaf remains in the schema for legacy/homebrew data and possible future
invocation or multiclass rules, but is **not** authored in the prerequisite editor.
Feat eligibility tied to class features (e.g. Fighting Style feats) is modeled via
`grants.featChoice` on the granting feature instead.

Display prose uses `formatRequirementExpression()`; the hero preview prefixes
`Requires` via `formatRequirementEditorPreview()` and updates live as conditions
change (`aria-live="polite"`). Character-builder evaluation
(`evaluateRequirementExpression()`) is a separate future slice.

See Storybook **Content/RequirementEditor → Grappler** for the canonical
sentence-builder layout example.

To reuse the editor on another content type: import the shared form module,
add `prerequisiteEditor: prerequisiteEditorSchema` to the form schema, slot in
`<RequirementEditor name="prerequisiteEditor" />`, and map
`toFormValues` / `toInput` through `requirementExpressionToEditor` /
`requirementEditorToExpression`.

---

## Content key mutability

Catalog records carry three distinct identifier layers. Authors edit **display names** only; keys are derived on create and locked afterward (no slug/id fields in dashboard forms).

| Layer               | Example                                 | Assigned                               | Mutable after create?                 |
| ------------------- | --------------------------------------- | -------------------------------------- | ------------------------------------- |
| Envelope **`id`**   | `srd-cc-5.2.1:fighter` or Mongo `_id`   | System seed / Mongo                    | **Never** — opaque FK for references  |
| Envelope **`slug`** | `fighter`, `wood-elf`                   | `deriveContentKey(name)` on first POST | **No** — homebrew and system patches  |
| Nested **`id`**     | `rage`, `darkvision` on traits/features | Same helper, scoped to parent          | **No** — rename display `name` freely |

Shared helpers: `packages/contracts/src/rpg/content/lib/envelope/content-key.ts` (`deriveContentKey`, `assignStableContentIds`, `assertStableContentIds`). Dashboard forms use `apps/dashboard/src/features/content/lib/forms/registry/content-form-key-helpers.ts`; the API normalizes writes in `apps/api/src/features/content/lib/apply-content-keys.ts` before Zod validation.

**Today:** homebrew records carry `status: 'draft' | 'published'` on the content envelope. Campaign managers (`owner`/`co-owner`) create with **Save draft** or **Publish**, promote drafts from the edit shell, and demote published homebrew when no active characters reference it. Non-managers receive only published records from list endpoints; slug assignment still happens on first POST (draft included).

**Validation intent:** authoring uses a wire-level `ContentValidationIntent` (`draft` | `publish`) that is distinct from persisted `ContentStatus`. Save Draft and edit-save on draft entities validate against relaxed `*Draft*` schema families in `@rpg/contracts`; Publish, edit-save on published entities, and promote re-validate against the publish-complete schemas. Types without registered draft schemas fall back to today's publish schemas for both intents until their phase lands. Shared helpers live in `packages/contracts/src/rpg/content/lib/validation/content-validation-intent.ts`, `envelope/draft-authored-content.ts`, and `envelope/content-input-schemas.ts`; the API selects input/stored schemas via `resolveWriteInputSchema` / `resolveStoredSchema` in `content-write-config.ts`.

### Known gaps (revisit later)

- **Cross-catalog slug references** — Some fields still store class **slugs**, not opaque ids (e.g. `spell.classIds`, skill slugs in `characterCreation.proficiencies.skills.choices[].from`). Locking a target’s slug does not break these while the slug stays unchanged; deleting and re-creating content under a new slug **will** break slug-based refs. No cascade migration exists.
- **Character model** — Not built yet. When added, characters should reference catalog records by envelope **`id`**, not slug or nested trait id, unless tracking per-feature state requires `(classId, featureId)`.
- **Delete + re-add** — Removing a nested trait/feature and adding a “new” row with the same display name gets a fresh derived id. Any future character state keyed by nested ids would not carry over.
- **Subclass lifecycle** — Subclasses inherit the envelope field structurally but promote/demote, draft list filtering, and lifecycle UI are deferred until the nested class editor save flow stabilizes.
- **Sibling uniqueness errors** — Duplicate derived slugs within a campaign surface as API `409 slug_conflict`. Nested id collisions within a parent are deduped (`darkvision-2`); friendly form validation is not yet surfaced.
- **Manual slug override** — Intentionally unsupported. Re-enabling would need an explicit admin/rename flow with reference counts, not silent PATCH.

---

## Delete homebrew content

Homebrew-only deletion is wired for all six registered catalog types. System SRD rows return `403 forbidden` on both the advisory availability check and `DELETE`; edit views hide the delete control when `entity.catalogLayer !== 'homebrew'`.

### Advisory GET vs authoritative DELETE

- `GET …/deletion-availability` exists **only for UX preflight**. It is not a lock or permission grant.
- `DELETE` always re-runs the full guarded validation path before mutating data.
- Callers must not delete homebrew documents by calling `homebrewModel.deleteOne` directly — all deletion goes through `deleteContentEntity` in `apps/api/src/features/content/lib/content-deletion.service.ts`.

### Contract shapes (`@rpg/contracts`)

| Shape                                | Role                                                                                                  |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `ContentDeletionAvailability`        | Advisory preflight — `{ status: 'allowed' }` or `{ status: 'blocked', blockers }`                     |
| `ContentDeletionResult`              | Authoritative delete outcome — `{ status: 'deleted' }` or `{ status: 'blocked', blockers }` on `409`  |
| `ContentUsageBlocker`                | Discriminated union — `kind: 'usage'` (`ContentUsageReference`), `kind: 'content'`, or `kind: 'rule'` |
| `ContentUsageReference`              | Domain identity for a blocking character — **no API hrefs**; dashboard resolves links locally         |
| `ContentEntryUsage`                  | Detail GET — `{ references, usedBy }` where `usedBy === references.length`                            |
| `ContentListUsageFields`             | List row — `{ usedBy, usedBySummary? }` when batch sources register                                   |
| `ContentInformationalUsageReference` | Informational ref (`kind: 'character' \| 'content'`) for overview/detail chrome                       |
| `ContentOverviewUsageScope`          | Overview metadata only — `'characters'` (v1) or `'complete'`; does not change resolver selection      |

### Campaign participant usage discovery (SSOT)

**Registration owns where references come from; delete/demote/access policy owns what those references prevent.**

Character (and future) usage discovery lives under
`apps/api/src/features/content/lib/content-usage/`:

| Piece                            | Role                                                                                                         |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `reference-sources/`             | Pure extract/index helpers (character field paths + equipment buckets)                                       |
| `defineContentUsage`             | Declares sources with `entry`/`batch` flags, derives resolvers, `overviewUsageScope` metadata                |
| `content-usage-registrations.ts` | One registration per surface (`ApiContentTypeKey` + `subclasses`)                                            |
| Purpose scopes                   | `viewer_display` (detail GET / overview batch) vs `authoritative_guard` (delete / demote / availability-off) |

- Skill proficiencies look up by **slug**; all other v1 surfaces by **id**.
- Purpose scopes — **overview batch is viewer-visible informational usage**; **mutation guards use authoritative campaign-wide usage**. Managers see equivalent counts on overview; non-managers may see a subset of character references. Labels/tooltips must not imply campaign-completeness for players.
- `overviewUsageScope` is **metadata only** — it does not change which sources run. V1 character-only batch uses `characters` so overview chrome can say “My characters” for players and “All characters” for managers honestly.
- Optional `resolveDeleteBlockers` / `resolveDemoteBlockers` remain **policy additive hooks** (extra rule blockers), not discovery overrides.
- Org members roster pagination is a **rich adapter** over the same registration discovery stack (`authoritative_guard`), not a parallel matcher path.

List responses attach `usedBy` / optional `usedBySummary` plus response-level `usageSummaryLabels` / `overviewUsageScope` when the surface registers batch sources. Detail: `GET …/content/:type/:id/usage` (and nested subclass twin).

### Authorization and entity resolution

Delete reuses the same entity resolution path as update (`resolveContentEntityForWrite` in `content-write.service.ts`): campaign scope, registry lookup, resolved catalog entity by id, homebrew collection selection keyed by `{ _id, campaignId }`, identical not-found behavior for unknown or cross-campaign ids.

Optional per-type hook on `ContentWriteConfig`:

```typescript
resolveDeleteBlockers?: (ctx: ContentDeleteContext) => Promise<ContentUsageBlocker[]>
```

Default: `[]`. Character usage blockers are always resolved via content-usage registration (`authoritative_guard`); the hook adds additional blockers only.

### Dashboard UX

Shared lib under `apps/dashboard/src/features/content/lib/delete/`:

- `useContentDeleteFlow` — availability check on click (button pending, no empty modal), confirm dialog, race handling (`409` → blocked dialog), navigate to overview on success.
- `ContentDeletionBlockedDialog` / `ContentDeletionConfirmDialog` — unified edit-view dialogs wired from `ContentEditShell`.

---

## Layer overview

```
packages/contracts/src/rpg/content/<type>.ts   ← Zod schemas, TypeScript types, DTOs
packages/contracts/src/rpg/vocab/            ← closed-set reference terms (when needed)
packages/catalog/src/<type>/                 ← System seed JSON + loadSeed* exports
tools/content-types/                         ← CONTENT_TYPE_INTEGRATION_MANIFEST (metadata-only drift index)
apps/api/src/features/content/
  <type>/
    <type>.config.ts               ← *Registration (read + write wiring; imports @rpg/catalog when bundled)
    homebrew-<type>.model.ts       ← (when homebrew is needed) Mongoose schema
    <type>-patch.model.ts          ← (when patches are needed) Mongoose schema
  content-types.ts                 ← Single-line registry entry (*Registration)
  content.routes.ts                ← GET /:contentType (registry-driven list)
  content.controller.ts            ← listContent + write handlers
apps/dashboard/src/features/content/<type>/          ← single-word: spells/; multi-word: skill-proficiencies/
  api/<type>-api.ts                ← fetch wrapper
  hooks/use-<type>.ts              ← TanStack Query hook + query key
  lib/<type>-display.ts            ← Detail view model (when detail page exists)
  lib/<type>-overview-columns.tsx  ← DataTable column/filter defs + stories
  routes/<type>-overview.tsx       ← Overview (list) page
  routes/<type>-detail.tsx         ← Detail page + stories
  index.ts                         ← Sub-area barrel
apps/dashboard/src/
  features/content/index.ts        ← Content feature barrel (hooks/components — not route screens)
  app/routes.ts                    ← ROUTES aggregator
  app/content-routes.ts            ← Catalog path builders (add new types here)
  app/lazy-routes.ts               ← Lazy route registrations (import route files directly)
  app/router.tsx                   ← React Router tree + breadcrumb handles
  features/homebrew/lib/hub/content-registry.ts  ← VISIBLE_SIDEBAR_CONTENT (sidebar + hub)
```

### Integration manifest (`@rpg/content-types`)

Semantic registries live in `@rpg/contracts` (`CONTENT_TYPE_KEYS`,
`CONTENT_TYPE_TERMS`, `CONTENT_TYPE_CAPABILITIES`). Domain admission and vocabulary
patterns: [packages/contracts/docs/vocab-ssot.md](../packages/contracts/docs/vocab-ssot.md)
(catalog content types use **domain-first** keys). Repository wiring metadata
lives in **`tools/content-types/`** as `CONTENT_TYPE_INTEGRATION_MANIFEST` —
path strings and flags only. Runtime registries remain authoritative; the
manifest supports drift tests and future scaffolding.

The manifest covers **top-level** `ContentTypeKey` values only. Nested resources
(e.g. subclasses) are excluded until a separate nested-resource manifest exists.
See [`tools/content-types/README.md`](../tools/content-types/README.md).

When adding a type: **admit** the key in `CONTENT_TYPE_KEYS` first (domain SSOT),
then add matching `CONTENT_TYPE_TERMS` and `CONTENT_TYPE_CAPABILITIES` entries,
add a manifest entry (`satisfies Record<ContentTypeKey, …>` enforces completeness),
then wire catalog, API, and dashboard layers. API and dashboard metadata are
declared when those integrations exist, so contracts-first phases do not need
placeholder files. Per-layer drift tests remain strict for every declared
surface.

---

## Step-by-step checklist

### 1. Contracts (`packages/contracts/src/rpg/content/`)

Create `<type>.ts` under `content/` following this pattern:

```typescript
import { z } from 'zod'
import {
  contentBodyBaseSchema,
  contentMetaSchema,
  contentPatchBaseSchema,
  slugSchema,
} from './envelope'

export const <type>BodySchema = contentBodyBaseSchema.extend({
  // type-specific fields
})

export const <type>Schema = contentMetaSchema.extend(<type>BodySchema.shape)
export type <TypeName> = z.infer<typeof <type>Schema>

export const create<TypeName>InputSchema = <type>BodySchema.extend({ slug: slugSchema })
export const update<TypeName>InputSchema = create<TypeName>InputSchema.partial()
export const <type>PatchSchema = contentPatchBaseSchema.extend({ patch: <type>BodySchema.partial() })
```

Rules:

- Always extend `contentBodyBaseSchema` (or `mediaBearingAuthoredContentBodySchema` when opting into managed `ContentMedia`) — never redefine `name` or `description`.
  It is the catalog-facing alias of the neutral `authoredContentBodySchema`; world
  content and seed contracts use that primitive without adopting catalog ownership semantics.
- `description` stores sanitized HTML; render catalog copy with `RichTextContent`.
- Avoid `z.enum` for open lists (items, feature names). Use `z.string()` unless the engine branches on the value.
- Name the stored type to avoid reserved words or collisions (e.g. `CharacterClass` not `Class`).

Re-export from `packages/contracts/src/rpg/content/index.ts` (the root barrel
re-exports the content layer automatically):

```typescript
export * from './<type>'
```

Add a `<type>.test.ts` covering (nested `__tests__/` by default —
[verification-artifacts.md](./verification-artifacts.md)):

- A well-formed system record parses correctly.
- A homebrew record (with `campaignId`) parses correctly.
- Required fields are validated.
- Optional fields can be omitted.
- `create*InputSchema` requires a slug in the contract DTO (the API derives it from `name` on POST; dashboard forms do not author slug).
- `update*InputSchema` allows partial updates; slug is omitted on PATCH (immutable after create).
- `*PatchSchema` requires `campaignId` and `targetId`.

If the type has a **closed set of ids** used as enums (weapon properties, armor
categories, skill slugs, etc.), add reference vocabulary under
`packages/contracts/src/rpg/vocab/` and derive the Zod enum from the map keys. Import
the schema into your content module — do not define vocab maps on the entity
file. See [packages/contracts/docs/structure.md](../packages/contracts/docs/structure.md).

#### Catalog content-type terms (`CONTENT_TYPE_TERMS`)

Catalog **collection names** (sidebar, breadcrumbs, overview headings, create
titles) are not field vocabulary. They live in
`packages/contracts/src/rpg/primitives/content/content-type-terms.ts` as
`CONTENT_TYPE_TERMS`, keyed by `ContentTypeKey`.

Three display layers — do not conflate them:

| Layer                | Registry                                     | Example                                |
| -------------------- | -------------------------------------------- | -------------------------------------- |
| Catalog content type | `CONTENT_TYPE_TERMS` / `*_CONTENT_TYPE_TERM` | `Species`, `Skill Proficiencies` (nav) |
| Proficiency domain   | `PROFICIENCY_DOMAIN_ENTRIES`                 | `Skills` (compact), grant row labels   |
| Field taxonomy       | `*_TERM` / option-set registry               | `CREATURE_TYPE_TERM` (within species)  |
| Workflow copy        | `defineMessage` catalogs                     | full validation sentences              |

Dashboard derives surface labels from key-based helpers in
`features/content/lib/content-type-labels.ts` (`getContentTypeCollectionLabel`,
`formatContentCreateHeading`, …). Contracts modules import `getContentTypeTerm`
directly. Sidebar and router crumbs derive collection labels from the same
helpers — do not hand-roll display strings.

`content-type-copy-drift.test.ts` fails when a copy-bearing binding redefines an
exact singular label, collection label, or singular or plural sentence form.
Use `getContentTypeTerm`, `getTermCollectionLabel`, and `getContentTypeSentenceForm`.
A word that is not the RPG content type needs a site-scoped exception with a
reason in `content-type-copy-drift.baseline.json`; do not allow that literal
globally. Normal runs only compare the checked-in baseline. Refresh it with
`UPDATE_CONTENT_TYPE_COPY_BASELINE=1`, then review the diff before checking it in.

Keep this registry centralized while its entries share ownership and dependencies.
Split it into domain modules only when those conditions change or the file becomes
hard to navigate; preserve the existing content barrel and aliases if it is split.

`pnpm vocab:audit` audits direct term usage across the workspace. Its repository-wide
usage-budget regression gate is intentionally deferred pending a baseline-stability
spike; see the audit package README. Vocabulary option-set
audits share the tool, so [vocabulary.md](./vocabulary.md) links here rather than
duplicating its policy.

##### Audit CLI (`@rpg/term-audit`)

Run from the repository root:

```sh
pnpm vocab:audit --content-type classes
pnpm vocab:audit --term skill-proficiencies --format json
pnpm vocab:audit --vocab-set creature-types
```

Target namespaces:

| Flag                  | Resolves                                                           |
| --------------------- | ------------------------------------------------------------------ |
| `--content-type <id>` | Catalog `ContentTypeKey` (`classes`, `spells`, …)                  |
| `--vocab-set <id>`    | Configurable vocabulary option set (`creature-types`, …)           |
| `--term <id>`         | Unambiguous id only; rejects collisions between the two registries |

Checked-in JSON baselines live under `tools/vocab/term-audit/baselines/` (with
`pre-migration/` snapshots). Regenerate after intentional copy changes; see the
package README.

**Configuration** — `tools/vocab/term-audit/term-audit.config.ts` records:

- `ignore` globs for generated artifacts and non-source files
- `contextual` entries: target, path glob, reason, and owner for occurrences that
  should remain literal (domain mechanics, field taxonomy, named game options)

Add a contextual entry when audit findings are intentional — do not maintain
prose-only exception lists. File-level entries mark every literal in that path as
`contextual` for the target.

**Intentional-exception policy** — migrate generic catalog nouns to
`content-type-labels.ts` helpers (dashboard) or `getContentTypeTerm` /
`getContentTypeSentenceForm` (contracts, catalog, API). Keep literals when the
phrase is domain-owned: spellcasting mechanics, feat eligibility rules, armor
class (AC), or named packages such as “Standard Equipment”.

**Equipment acceptance matrix** — parent catalog chrome uses the `equipment`
content-type term; family, kind, and category surfaces use their dedicated
vocab registries (`equipment-family-paths`, `EQUIPMENT_KIND_LABELS`, …). Do not
substitute parent-term copy into family/kind contexts, and do not use family
labels for the hub/parent collection heading.

#### Reference vocabulary (`GameTermEntry`)

Use this when a closed id set needs both a display label and SRD rule text
(tooltips, detail pages, form help). Shared shape in `vocab/types.ts`; modules
live under `packages/contracts/src/rpg/vocab/` (nested folders OK, e.g.
`vocab/weapon/property.ts`):

```typescript
export type GameTermEntry = {
  readonly label: string
  readonly description: string
}
```

Pattern (see `SENSE_ENTRIES`, `ALIGNMENT_ENTRIES`, `CREATURE_SIZE_ENTRIES`,
`DAMAGE_TYPE_ENTRIES`, `WEAPON_PROPERTY_ENTRIES`, `WEAPON_MASTERY_ENTRIES`, and
`ARMOR_CATEGORY_ENTRIES` in `vocab/sense.ts`, `vocab/alignment.ts`,
`rpg/vocab/creature-size.ts`, `rpg/vocab/damage/physical.ts`, `rpg/vocab/weapon/property.ts`,
`vocab/weapon/mastery.ts`, and `vocab/armor/category.ts`). Campaign-customizable
sets such as creature types ship seed JSON from `@rpg/catalog/vocabulary` instead
of a closed `*_ENTRIES` map in contracts — see [vocabulary.md](./vocabulary.md)
for seed vs patch storage, validation, and how to add the next set.

```typescript
import type { GameTermEntry } from '../vocab/types' // adjust relative path from content/

export const THING_ENTRIES = {
  'slug-a': {
    label: 'Display A',
    description: 'SRD rule text for this term…',
  },
  // ...
} as const satisfies Record<string, GameTermEntry>

export type ThingId = keyof typeof THING_ENTRIES
export const THING_IDS = Object.keys(THING_ENTRIES) as [ThingId, ...ThingId[]]
export const thingIdSchema = z.enum(THING_IDS)

export function getThingEntry(id: string): GameTermEntry | undefined {
  return THING_ENTRIES[id as ThingId]
}

export function getThingLabel(id: string): string {
  return getThingEntry(id)?.label ?? id
}
```

Rules:

- **Keys** drive validation (`z.enum`); never maintain a parallel string-literal
  array that can drift from the map.
- **Descriptions** are reference vocabulary, not fields on catalog records. Per-item
  prose that varies (e.g. a weapon's `specialRules` for the `special` property)
  stays on the entity schema.
- Add a companion test asserting every enum member has a non-empty `label` and
  `description`, and that `Object.keys(ENTRIES)` matches the derived id tuple
  (placement → [verification-artifacts.md](./verification-artifacts.md)).

#### Display names only (`NAME_MAP`)

When you only need id → label (no SRD text yet), a flat map is still fine:

```typescript
export const THING_NAMES = { 'slug-a': 'Display A', ... } as const
export type ThingSlug = keyof typeof THING_NAMES

export function getThingName(id: string): string {
  return THING_NAMES[id as ThingSlug] ?? id
}
```

For content-backed references such as **classes** and **skill proficiencies**, resolve display
names from the campaign catalog (`CharacterClass.name`, `SkillProficiency.name`) or use the
module fallback helper only when no record is loaded.
Prefer `*_ENTRIES` when rule text is available or likely soon.

#### Discriminated-union content types (variant pattern)

Most content types are a single object shape and use the one-liner DTOs above
(`<body>.extend({ slug })`, `.partial()`). Some types instead cover several
sub-kinds whose fields genuinely differ (only a few fields are universal). Model
those as a Zod **discriminated union** on a `kind` field — one content type, one
registry entry, scales by adding a union variant instead of a new content type.
`content/equipment/` (weapon, armor, adventuring_gear, tool, mount, vehicle,
service, magic_item) is the reference implementation.

**Dashboard routing:** Equipment uses one API list (`GET …/equipment`) and
family-scoped URLs under `/campaigns/:id/equipment/:family/…`. Family path
segments map to `EquipmentKind` via
`equipment/lib/shared/equipment-family-paths.ts` (`weapons`, `armor`,
`adventuring-gear`, `magic-items`, `tools`, `mounts`, `vehicles`, `services`).
Create/edit on a family route omit the Kind field — the URL fixes the kind. See
[`apps/dashboard/src/features/content/equipment/README.md`](../apps/dashboard/src/features/content/equipment/README.md).

Rules specific to union-shaped types:

- Define one body schema per `kind` from a shared base
  (`<base>.extend({ kind: z.literal('<kind>'), ...fields })`); put only that
  kind's real fields on each variant.
- The four derived schemas (`<type>Schema`, `create*`, `update*`, `*Patch`) must
  be written as **explicit array literals** of the variants — do NOT build them
  by `.map()`-ing a transform over a variant tuple. Mapping collapses the
  variants through `.extend`/`.partial` and loses per-kind narrowing.
- `z.discriminatedUnion` (Zod v4) takes `(discriminator, [variantA, variantB, ...])`
  and requires a non-empty tuple of object schemas, each carrying the literal
  discriminator.
- Stored shape: union of `contentMetaSchema.extend(<variant>.shape)`.
- `create*`: union of `<variant>.extend({ slug: slugSchema })`.
- `update*` / `*Patch` bodies: union of `<variant>.partial().extend({ kind: <variant>.shape.kind })`
  — `.partial()` makes everything optional, so re-pin `kind` (the discriminant)
  as required. `create`-derived updates omit `slug` (immutable after create); system patch bodies also omit `slug`.
- Keep a `KIND_ENTRIES` map (the `GameTermEntry` pattern) or `KIND_LABELS` map +
  `getXKindLabel(kind)` helper for kind display names and filter options.

### 2. Catalog seed data (`packages/catalog/src/<type>/`)

Create seed JSON under `data/srd-cc-5.2.1/` with objects that satisfy `<type>Schema`. Every record must include all `contentMetaSchema` fields:

```json
{
  "id": "srd-cc-5.2.1:<slug>",
  "slug": "<slug>",
  "rulesetId": "srd-cc-5.2.1",
  "source": "system",
  "campaignId": null,
  "createdAt": "2024-05-21T00:00:00.000Z",
  "updatedAt": "2024-05-21T00:00:00.000Z",
  ...typeSpecificFields
}
```

Add a co-located `index.ts` that validates JSON at module load and exports
`loadSeed<TypeName>s` / `seed<TypeName>Slugs`. See existing packages such as
[`packages/catalog/src/species/index.ts`](../packages/catalog/src/species/index.ts)
and [`packages/catalog/src/species/index.test.ts`](../packages/catalog/src/species/index.test.ts).

Register the catalog subpath in [`packages/catalog/package.json`](../packages/catalog/package.json)
`exports` and add a manifest entry in
[`tools/content-types/src/content-type-integration-manifest.ts`](../tools/content-types/src/content-type-integration-manifest.ts).

When a type intentionally has no bundled system records, do not create an empty
seed package for symmetry. Declare `catalog: { bundledContent: 'none' }` in the
integration manifest and omit the API config's `system` capability.

The manifest models that topology as a discriminated union:

```ts
type CatalogIntegration =
  | { bundledContent: 'bundled'; packageName: string }
  | { bundledContent: 'none' }
```

`bundledContent: 'bundled'` means the type owns an `@rpg/catalog/<type>` seed
export and may provide an API system layer. `bundledContent: 'none'` means
normal records come from another layer, typically campaign-authored content.
It is a package/loader declaration—not a user-facing provenance policy.

#### Homebrew UI label exceptions

Campaign-authored records continue to persist `catalogLayer: 'homebrew'` regardless
of how the dashboard presents that provenance. By default, content overviews
and headings show the Homebrew badge, catalog-layer column, and catalog-layer filter.

A content type may suppress that UI language only through the exhaustive
`CONTENT_TYPE_PRESENTATION` policy in
`apps/dashboard/src/features/content/lib/content-type-presentation.ts`.
Organizations are the initial exception because all organization records are
campaign-authored in V1 and repeatedly labeling them Homebrew adds no useful
distinction.

Exception rules:

- Never infer UI labeling from `bundledContent`; bundling may change without
  changing the product meaning of provenance.
- Suppression affects only catalog-layer badges, labels, columns, and filters. It does
  not change stored `catalogLayer`, authorization, deletion rules, draft/publish state,
  or campaign availability.
- Add exceptions by content-type key in the exhaustive policy, consume them
  through shared presentation helpers, and update the policy coverage tests.
  Do not add route- or component-specific `organizations` conditionals.
- Document the product rationale so a future bundled catalog does not silently
  remove or restore Homebrew language.

### 3. Catalog seed tests (`packages/catalog/src/<type>/index.test.ts`)

Assert:

- Correct count of seed records.
- All records use `catalogLayer: 'system'`, `campaignId: null`, `rulesetId` matching input.
- `id === \`${rulesetId}:${slug}\`` for every record.
- Unique slugs.

The API imports loaders from `@rpg/catalog/<type>` in each type's `*.config.ts`
— it does not co-locate seed JSON under `apps/api`.

### 4. Mongoose models (when homebrew/patches are needed)

**Patch model** — use `createContentPatchModel` from the shared factory. Every content type's patch collection has the same `{ campaignId, targetId, patch }` shape; the factory handles schema creation, unique indexing, and Mongoose model registration:

```typescript
// <type>-patch.model.ts
import { createContentPatchModel } from '../lib/content-patch-model'

export const <TypeName>PatchModel = createContentPatchModel('<TypeName>Patch')
```

See `apps/api/src/features/content/lib/content-patch-model.ts` for the factory, and `skill-proficiency-patch.model.ts` / `class-patch.model.ts` as examples.

**Homebrew model** — each type's homebrew schema is type-specific (it stores the full body). Skip this until homebrew authoring UX is built:

```typescript
// homebrew-<type>.model.ts — stores { campaignId, rulesetId, slug, ...body }
```

See `apps/api/src/features/content/classes/homebrew-class.model.ts` for the canonical pattern.

### 5. Content type config (`apps/api/src/features/content/<type>/<type>.config.ts`)

```typescript
import type { <TypeName> } from '@rpg/contracts'
import type { ContentTypeConfig } from '../lib/content-type-config'
import type { OverlayPatch } from '../lib/resolve-catalog'
import { loadSeed<TypeName>s, seed<TypeName>Slugs } from '@rpg/catalog/<type>'
import { <TypeName>PatchModel } from './<type>-patch.model'

interface <TypeName>PatchRecord {
  targetId: string
  patch: Record<string, unknown>
}

export const <type>ContentConfig: ContentTypeConfig<<TypeName>> = {
  type: '<kebab-plural>',
  system: {
    load: loadSeed<TypeName>s,
    slugs: seed<TypeName>Slugs,
    loadPatches: async (campaignId) => {
      const docs = await <TypeName>PatchModel.find({ campaignId }).lean<<TypeName>PatchRecord[]>()
      return docs.map<OverlayPatch>((d) => ({ targetId: d.targetId, patch: d.patch }))
    },
  },
  loadHomebrew: async (_campaignId, _rulesetId) => [],  // replace when homebrew lands
}
```

For a campaign-authored type with no bundled catalog, omit `system`:

```typescript
export const <type>ContentConfig: ContentTypeConfig<<TypeName>> = {
  type: '<kebab-plural>',
  loadHomebrew: async (campaignId, rulesetId) => {
    // load campaign-owned records
  },
}
```

Types without bundled system content omit the entire system capability and
therefore do not need a patch loader.

### 6. Registry (`apps/api/src/features/content/content-types.ts`)

Add one entry bundling the type's `*Registration`:

```typescript
'<kebab-plural>': <type>Registration,
```

Optional: set `resolveForCampaign` on the entry when read logic differs from the default kernel (classes today — derived skill proficiencies).

### 7. List route (no new controller function)

List GET is registry-driven. After step 6, `GET /api/campaigns/:campaignId/content/<kebab-plural>` is served by the shared `listContent` handler — no change to `content.routes.ts` or `content.controller.ts`.

Ensure the registration's `write.responseKey` matches what the dashboard API client destructures (camelCase JSON key, e.g. `skillProficiencies` for `skill-proficiencies`).

Bespoke list routes are reserved for shapes that differ from the catalog list (today: `GET …/classes/:classId/subclasses` only).

### 8. Dashboard API client (`apps/dashboard/src/features/content/<camelPlural>/api/<kebab-plural>-api.ts`)

```typescript
import type { <TypeName> } from '@rpg/contracts'
import { request } from '@/lib/api-client'

export async function list<TypeName>s(campaignId: string): Promise<<TypeName>[]> {
  const { <camelPlural> } = await request<{ <camelPlural>: <TypeName>[] }>(
    `/api/campaigns/${campaignId}/content/<kebab-plural>`,
    undefined,
    'Could not load <display name>.',
  )
  return <camelPlural>
}
```

### 9. TanStack Query hook (`hooks/use-<kebab-plural>.ts`)

```typescript
import { useQuery } from '@tanstack/react-query'
import { list<TypeName>s } from '../api/<kebab-plural>-api'

export const <camelPlural>QueryKey = (campaignId: string) =>
  ['campaigns', campaignId, 'content', '<kebab-plural>'] as const

export function use<TypeName>s(campaignId: string | undefined) {
  return useQuery({
    queryKey: campaignId ? <camelPlural>QueryKey(campaignId) : [],
    queryFn: () => list<TypeName>s(campaignId!),
    enabled: Boolean(campaignId),
  })
}
```

### 10. Column/filter definitions (`lib/<kebab-plural>-overview-columns.tsx`)

```typescript
import { buildContentColumns, buildContentFilters } from '../../lib/overview/content-table-config'
import { ROUTES } from '@/app/routes'

const TYPE_MIDDLE_COLUMNS: ColumnDef<<TypeName>>[] = [ /* type-specific columns */ ]
const TYPE_SPECIFIC_FILTERS: FilterDef[] = [ /* type-specific filters */ ]

export function <camelPlural>Columns(campaignId: string) {
  return buildContentColumns<<TypeName>>(TYPE_MIDDLE_COLUMNS, {
    nameHref: (row) => ROUTES.content.<camelPlural>.detail(campaignId, row.id),
  })
}
export const <camelPlural>Filters = buildContentFilters(TYPE_SPECIFIC_FILTERS)
```

Add `*.stories.tsx` (CSF3, `title: 'Content/<TypeName>s/<TypeName>sOverviewColumns'`) —
nested `__stories__/` by default ([verification-artifacts.md](./verification-artifacts.md)).

### 11. Overview route (`routes/<kebab-plural>-overview.tsx`)

Follow the `ClassesOverview` pattern:

- Destructure `campaignId` from `useParams`.
- Render a loading/error state before the table.
- Use `<DataTable>` with `columns`, `filters`, `rowActions`, `caption`.

### 12. Detail route (`routes/<kebab-singular>-detail.tsx`)

Follow the `ClassDetail` pattern:

- Load the full list query (no per-id endpoint — find client-side with `findById`).
- Inner component calls `useSetBreadcrumbLabel(item.name)` for dynamic breadcrumb.
- Use `ContentDetailLayout` (`statRows` or `metadata`, `descriptionContent`, `children`) — it renders `PageShell width="wide"` by default. Wide tables and sections belong in the layout body as `ContentDetailSection` panels. See [feature-conventions.md](../apps/dashboard/docs/feature-conventions.md).
- Edit link targets `ROUTES.content.<camelPlural>.edit(campaignId, itemId)`.

Add `*.stories.tsx` (CSF3, `title: 'Content/<TypeName>Detail'`) — nested
`__stories__/` by default ([verification-artifacts.md](./verification-artifacts.md)).

### 13. Sub-area barrel (`index.ts`)

Export hooks and query keys only — **do not** re-export route screens (they are
lazy-loaded via direct path imports in `lazy-routes.ts`; barrel re-exports defeat
code splitting). See
[code-splitting.md](../apps/dashboard/docs/code-splitting.md).

```typescript
export { use<TypeName>s, <camelPlural>QueryKey } from './hooks/use-<kebab-plural>'
```

Optional: export non-route helpers other sub-areas need (e.g. column builders).

### 14. Content feature barrel (`apps/dashboard/src/features/content/index.ts`)

Re-export hooks, shared shells, and form infra from sub-areas — **not** route
screen components. Create/edit route exports that exist today are legacy; new
types should omit them.

```typescript
export { use<TypeName>s, <camelPlural>QueryKey } from './<kebab-plural-or-camel>'
```

### 15. Route constants (`apps/dashboard/src/app/content-routes.ts`)

Add the new type to `CONTENT_ROUTES` (aggregated by `routes.ts` as `ROUTES.content`):

```typescript
<camelPlural>: {
  overview: (campaignId: string) => `/campaigns/${campaignId}/<kebab-plural>`,
  detail: (campaignId: string, itemId: string) => `/campaigns/${campaignId}/<kebab-plural>/${itemId}`,
  edit: (campaignId: string, itemId: string) => `/campaigns/${campaignId}/<kebab-plural>/${itemId}/edit`,
  create: (campaignId: string) => `/campaigns/${campaignId}/<kebab-plural>/new`,
},
```

Note: URL segments and dashboard/API subfolders use the content type key (kebab-case when multi-word, e.g. `skill-proficiencies/`). `ROUTES.content.*` object keys and JSON response keys stay camelCase (`skillProficiencies`).

For an authorable type, also map the form definition's API `routeKey` to its
`CONTENT_ROUTES` section in
`apps/dashboard/src/features/content/lib/forms/shells/layout/content-form-navigation.ts`.
The shared create shell uses this registration to navigate to the saved
entity's edit route. Add a post-create navigation test for the new type; the
route-manifest drift test only verifies the `CONTENT_ROUTES` entry itself.

### 16. Lazy routes (`apps/dashboard/src/app/lazy-routes.ts`)

Import route modules directly. Use `lazyNamed` and `withRouteSuspense` for overview
and detail. Add both create and edit to the typed `contentFormRouteLoaders` map
and use those loaders to build the suspended route wrappers. Each create and
edit route passes its owning definition directly to the shared shell. The route
contract tests verify that both shells receive the definition for the mapped
content type. Create and edit loaders reject a missing or non-component route
export and identify the expected export in the error. Verify the
[route manifest](../apps/dashboard/src/app/content-routes.integration-manifest.test.ts)
and the [production create and edit loaders](../apps/dashboard/src/app/content-form-routes.test.tsx).

### 17. React Router (`apps/dashboard/src/app/router.tsx`)

Import the `*Route` wrappers from `@/app/lazy-routes`, then add under
`campaigns/:campaignId` (match the `classes` tree):

```typescript
{
  path: '<kebab-plural>',
  element: <Outlet />,
  handle: {
    crumb: (params) => ({
      label: '<Display Plural>',
      href: ROUTES.content.<camelPlural>.overview(params.campaignId!),
    }),
  } satisfies CrumbHandle,
  children: [
    { index: true, element: <<TypeName>sOverviewRoute /> },
    {
      path: 'new',
      element: <<TypeName>CreateRoute />,
      handle: { crumb: () => ({ label: 'New' }) } satisfies CrumbHandle,
    },
    {
      path: ':<singularId>',
      element: <Outlet />,
      handle: {
        crumb: (_params, { entityLabel }) => ({ label: entityLabel ?? '…' }),
      } satisfies CrumbHandle,
      children: [
        { index: true, element: <<TypeName>DetailRoute /> },
        {
          path: 'edit',
          element: <<TypeName>EditRoute />,
          handle: { crumb: () => ({ label: 'Edit' }) } satisfies CrumbHandle,
        },
      ],
    },
  ],
},
```

Detail routes call `useSetBreadcrumbLabel(item.name)`. Edit routes inherit the
entity crumb via `ContentEditShell` (`useSetBreadcrumbLabel(entity.name)` once
the entity resolves).

### 18. Sidebar and Homebrew hub (`features/homebrew/lib/hub/content-registry.ts`)

Add an entry to `VISIBLE_SIDEBAR_CONTENT` (drives campaign sidebar **and**
Homebrew hub cards — keep in sync with `HOMEBREW_SUMMARY_CONTENT_TYPE_KEYS` in
contracts). Derive `label` from `getContentTypeCollectionLabel(contentType)` —
do not hardcode the display string:

```typescript
{
  contentType: '<kebab-plural>',
  label: getContentTypeCollectionLabel('<kebab-plural>'),
  overview: ROUTES.content.<camelPlural>.overview,
  create: ROUTES.content.<camelPlural>.create,
},
```

When the type appears in the campaign sidebar, add a row to
`CAMPAIGN_SIDEBAR_CONTENT_SECTION` in
`apps/dashboard/src/components/layout/sidebar/lib/campaign-sidebar-content-section.ts`
(`game-library` vs `world`). The map is exhaustive over
`HOMEBREW_SUMMARY_CONTENT_TYPE_KEYS`.

---

## Naming conventions

| Concept                 | Convention                                       | Example                              |
| ----------------------- | ------------------------------------------------ | ------------------------------------ |
| Dashboard/API subfolder | content type key (kebab-case when multi-word)    | `skill-proficiencies/`, `spells/`    |
| URL segment             | kebab-case plural                                | `/skill-proficiencies`               |
| API route key           | kebab-case plural                                | `'skill-proficiencies'`              |
| JSON response key       | camelCase plural                                 | `{ skillProficiencies: [...] }`      |
| Query key               | `['campaigns', id, 'content', '<kebab-plural>']` |                                      |
| Contract type           | PascalCase, avoid reserved words                 | `CharacterClass`, `SkillProficiency` |
| Seed file               | `<kebab-plural>.json`                            | `skill-proficiencies.json`           |

---

## Design decisions to make for each new type

| Decision                         | Guidance                                                                                                                                                                                                                                                                                            |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Mongoose models now or stub?** | Stub (`return []`) if no homebrew/patch UX exists yet. Models take ~1 hour to add later.                                                                                                                                                                                                            |
| **Managed images?**              | Opt in via `CONTENT_TYPE_MEDIA_DOMAIN` + `mediaBearingAuthoredContentBodySchema`; dashboard/API follow `CONTENT_TYPE_MEDIA_ENABLED_KEYS`. Non-media types use identity fallback icons only — see [`apps/dashboard/docs/content-managed-media.md`](../apps/dashboard/docs/content-managed-media.md). |
| **Nested resources?**            | Use a separate schema + `GET /<parent>/:id/<child>` if the child is too large to embed (e.g. subclasses). Otherwise embed — e.g. `species` lineages/ancestries as optional `heritage` on the species body (`content/species/`).                                                                     |
| **Write endpoints?**             | Defer. Add `create*InputSchema` / `update*InputSchema` / `*PatchSchema` to contracts now (they cost nothing), wire API endpoints when authoring UX is built.                                                                                                                                        |
| **Per-id GET?**                  | Not needed — detail pages resolve client-side from the full list query. Add only if list size makes this impractical.                                                                                                                                                                               |
| **Dual-ownership fields?**       | One authoritative owner per relationship; derive inverse views at read time. See [cross-content-relationships.md](./cross-content-relationships.md) and [Skill ↔ class association](#skill--class-association). Never mirror reciprocal arrays on both types.                                       |

---

## Subclass ownership (nested under classes)

Subclasses are **not** registered in `content-types.ts`. They use nested routes and a dedicated API folder (`apps/api/src/features/content/subclasses/`).

| Layer               | Source                                                    | Persistence / API                                                                    |
| ------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| **System**          | `@rpg/catalog/classes` (`subclasses.json`)                | Read-only seed; listed via `GET …/classes/:classId/subclasses`                       |
| **Homebrew**        | `HomebrewSubclassModel`                                   | `POST/PATCH/DELETE …/classes/:classId/subclasses/:subclassId`                        |
| **Overlay patch**   | `SubclassPatchModel`                                      | Partial edits on system ids via nested PATCH                                         |
| **Campaign access** | `ContentCampaignAccessModel` (`targetType: 'subclasses'`) | `GET/PATCH …/subclasses/:subclassId/campaign-access` (`campaignAccess` on list rows) |

List responses include **all** subclasses for the class with `campaignAccess` per row (default available / `all_players`). Dashboard **Save subclass** sends the full body; campaign access is edited in the subclass panel via `PATCH .../campaign-access`.

Delete is blocked with `409` when campaign characters reference the subclass (`classes[].subclassId`).

---

## Class spellcasting (reference)

Class spellcasting splits **activation**, **configuration**, and **starting recommendations**:

```text
features[] → managed Spellcasting / Pact Magic feature (level, name, optional intro, available)
           → grantGroups: [{ grants: [{ kind: 'spellcasting' }] }]
spellcasting → slot reference, selection semantics, capacity curves, gear, recommendations[], focusKinds, cantripSelection
```

The granting feature owns **unlock level** and optional narrative **`intro`** only. Publish rejects non-empty **`description`** on that row (`spellcastingGrantingFeatureDescriptionForbidden` in `class.ts`). **Authoring order:** Introduction → generated rules (`RulesPreview`). Player-facing mechanics (quotas, recovery, change policy, ability, focus kinds, recommendations) come from **`formatClassSpellcastingFeatureRules`** → `StatBlockProseDocument`, shown in authoring via `RulesPreview` and on class detail via `StatBlockProseView` (intro HTML renders before the generated document). The preview uses the same `spellcastingFromFormValues` adapter as save. Progression **curves stay absolute class levels**; moving the feature does not rebase them.

| Field                                     | Rules text role                                                                                                                                                                                                                           |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SlotProgression.recovery` (Rules Config) | Slot restoration sentence in generated rules (`formatRestRecoveryClause`). Runtime restoration is not implemented — see gap `spell-slot-tracking` in [srd-mechanical-coverage.md](../packages/contracts/docs/srd-mechanical-coverage.md). |
| `spellcasting.cantripSelection.change`    | Cantrip replacement clause from compiled cantrip `mutation`. Execution is not implemented — gap `spell-replacement-execution`.                                                                                                            |
| `spellcasting.focusKinds`                 | Spellcasting Focus noun phrases (`class-spellcasting-focus-kind` vocabulary, including `musical_instrument` and `spellbook`). Authoring is SSOT; equipment inference does not backfill missing kinds for rules text.                      |
| `recommendations[]`                       | Optional spell names in generated rules when catalog ids resolve; still picker hints only and never changes quotas.                                                                                                                       |

**Wizard spellbook sidebar** (copying found spells, physical book details) is **not** generated — gap `learned-collection-acquisition` in [srd-mechanical-coverage.md](../packages/contracts/docs/srd-mechanical-coverage.md). Do not describe the Wizard document as full SRD parity.

**Future:** feature-level `provenance.excerpt` (monster pattern) for SRD reference text — not `description` and not in scope until class entry provenance is registered.

The optional `spellcasting` block (`content/classes/spellcasting/spellcasting.ts`) owns **how** casting works. The dedicated granting feature in `features[]` owns **when** it unlocks. Rules Config owns **slot tables only**.

Publish requires `Class.spellcasting` and exactly one `kind: 'spellcasting'` feature row together
(see `refineClassBodyFeaturesAggregate` on `classStoredBodySchema`).

### Class record shape

| Field               | Role                                                                                                                                                                                                                                                                                       |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `slotProgressionId` | Ruleset slot progression id (Full / Half / Pact / custom). Drives spell-slot columns only.                                                                                                                                                                                                 |
| `spellSelection`    | L1+ selection semantics (`limitedRepertoire`, `prepareFromClassList`, `prepareFromLearnedCollection`) plus change policy and optional spellbook acquisition.                                                                                                                               |
| `progression`       | Independent sparse capacity curves: `cantrips`, `repertoire`, `preparedSpells`. Absolute class levels — not rebased when the granting feature level changes.                                                                                                                               |
| `ability`           | Spellcasting ability for this class.                                                                                                                                                                                                                                                       |
| `requiredGear`      | Optional class-critical spellcasting gear (e.g. Wizard spellbook).                                                                                                                                                                                                                         |
| `focusKinds`        | Optional spellcasting focus kinds this class can use.                                                                                                                                                                                                                                      |
| `recommendedGear`   | Optional strong-tier spellcasting gear suggestions.                                                                                                                                                                                                                                        |
| `recommendations`   | Optional advisory starting spell lists keyed by semantic target (`cantrips` \| `level1Plus`). Omitted `classLevel` means the granting feature’s activation level. Eligibility uses `maxSelectableSpellLevel` at that level (no `spellLevel` field). Never grants spells or changes quotas. |

SRD rules prose lives on the managed granting feature (`id: spellcasting` or `pact-magic`), not on `Class.spellcasting`. Do **not** persist `spellcasting.level` or `spellcasting.featureId`.

`slotProgressionId`, `spellSelection`, and `progression` are **independent** — a class may combine any compatible set (e.g. Full caster slots + Wizard-style spellbook/prepared selection + cantrip/prepared curves).

### Rules Config slot progressions

Authoring lives under **Character Configuration → Progression → Spellcasting**:

- **Slot progressions** — shared spell slot tables (`full-caster`, `half-caster`, `pact-magic`, or custom). Each row includes required **`recovery`** (`long` vs `short` for Pact). Leveled hosts use 1st–9th columns; pact hosts use slot count + slot level.

Contracts: `packages/contracts/src/rpg/campaign/rules/spellcasting-progression/`. Catalog seed: `packages/catalog/src/spellcasting-progressions/data/<ruleset>/slot-progressions.json`.

### Dashboard authoring UI

The class form Spellcasting tab (`class-spellcasting-form-fields.ts`) exposes:

- **Has spellcasting** — form-only toggle; turning on reconciles config + managed granting feature; turning off confirms before removing both.
- **Spellcasting feature summary** — links authors to the Features tab for level, name, introduction, generated rules preview, and campaign availability.
- **Slot progression** — combobox of resolved ruleset slot progressions.
- **Spell selection model** — semantic L1+ selection (`limitedRepertoire`, prepare-from-list, prepare-from-learned-collection) plus change policy.
- **Grants cantrips** — toggles the Cantrips column; optional **cantrip change** package (`spellcasting.cantripSelection.change`) when cantrips are enabled.
- **Spellcasting progression table** — merged cantrip / repertoire / prepared capacity curves (TableBuilder).
- **Recommended starting spells** — cantrip and level-1 comboboxes authoring `recommendations[]`.
- **Spellbook acquisition shorthand** — for learned-collection classes, regular mode uses Starting / per-level / through-level numbers that materialize to a gain curve on save; irregular curves use the table editor escape hatch.

The managed granting feature carries a read-only `{ kind: 'spellcasting' }` grant (not an Add Grant menu item). Delete or make-unavailable on that feature confirms before suppressing spellcasting.

The read-only class detail **progression table** (`ClassProgressionTable`) composes class-owned capacity columns from `progression` with the referenced slot table and lists **Spellcasting** / **Pact Magic** from the managed feature at `feature.level`.

### Class preview rail

Class create/edit registers `ContentFormDef.preview` (`class-preview-projection.ts`). The compact rail is structural `@rpg/ui` `PreviewRail` chrome plus a Class projection: live identity facts, per-tab section summaries, publish-schema readiness (same helper as Publish), and **Preview as player** (in-memory `ClassDetailViewModel` → `ClassDetailBody`). Types without a `preview` block use the default content form shell width from `resolveContentFormLayout`.

### Read-only detail view

`ClassProgressionTable` on the class detail page fill-forwards `cantrips` and `spellsAvailable`, shows feature-table columns from `features[].tables[]`, and spell-slot columns via `formatSpellLevel` from `@rpg/contracts`. Stories: `Content/Classes/ClassProgressionTable`.

---

## Class feature tables (reference)

Structured progression data lives on **features**, not on the class body. The legacy top-level `resources[]` field and its dashboard authoring UI were removed; feature tables are the replacement.

### Ownership and shape

| Field                 | Location                       | Role                                                                                                            |
| --------------------- | ------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `tables[]`            | `features[]` (custom features) | Optional `ContentTable` union (`levelProgression` \| `general`) owned by the feature that unlocks them          |
| `columns[]`           | each table                     | Discriminated by `valueType`: `number`, `dice`, or `text`; number columns may set `format: 'plain' \| 'signed'` |
| `id` (table / column) | embedded subrecord             | Stable `slugSchema` key for references; `label` / `name` are editable display copy                              |

Contracts: `packages/contracts/src/rpg/content/tables/` (generic progression tables) and `packages/contracts/src/rpg/content/classes/class-feature-table.ts` (feature-level refinements and `collectFeatureProgressionColumns`).

### Breakpoints and carry-forward

- Entry levels use **`absoluteLevelSchema` (1–100)**; effective max is enforced at authoring via campaign rules (`allowedLevels`), not in the generic schema.
- Entries must be in **strictly ascending** order by level in persisted JSON; out-of-order catalog data fails validation (no silent sort on parse).
- Every entry level must be **≥ the owning feature's `level`** (feature-level refine).
- **Carry-forward:** at character level _L_, a column resolves to the last entry where `entry.level ≤ L`; before the first entry → `undefined`. Each column carry-forwards independently.
- **`projectProgressionTableRows`** derives dense rows for display — never persisted.
- **`formatProgressionTableValue`** is the display SSOT for table cells (signed numbers, dice, plain text).

Import-only helper: `normalizeProgressionTableColumnEntries()` sorts entries for migrations; it is not wired into Zod parse.

### Progression table column order

`collectFeatureProgressionColumns(features)` (contracts) determines read-only column order:

1. `features[]` array order
2. → `tables[]` order within each feature
3. → `columns[]` order within each table

Only `kind: 'levelProgression'` tables contribute columns. Stable React key: `` `${featureId}.${tableId}.${columnId}` ``.

### Dashboard authoring

- Feature `tables[]` is an **atomic form value** on each feature row (`class-feature-form-fields.ts`). The shared `TableBuilderModal` owns an isolated draft form; Save returns one valid `ContentTable` and the parent replaces `tables[index]` via `setValue`.
- `FeatureTablesSection` lists tables with metadata `N columns · M breakpoints` (progression) or row/column counts (general) and opens `TableBuilderModal` with host config: `allowedKinds`, `recommendedKind`, and `allowedLevels`.
- Table kind is selectable when creating a new table (`mode: 'create'`) and multiple kinds are allowed; editing an existing table locks kind as read-only metadata regardless of parent content status.
- Read-only rendering: `ContentTableView` dispatches to `ProgressionTableView` or `GeneralTableView`. Class feature detail renders **general** `feature.tables[]` inline below description via `ClassFeatureItem`; progression tables remain on `ClassProgressionTable` only. Builder preview uses the tolerant `ProgressionTablePresentation` model.

### Content enrichment vs migration

Phase 2 migrated 16 legacy class `resources[]` rows onto their owning features (Barbarian Rage, Fighter Second Wind, etc.). **Weapon Mastery** on Ranger, Rogue, and Paladin was added separately as flat L1 `masteries: 2` tables — semantic enrichment from SRD prose ("two kinds of weapons"), not a legacy resource migration. Wizard remains the only SRD class with no feature tables.

---

## Spell description tables (reference)

Spells may embed structured tables in `description` HTML via `<div data-rpg-table-id="…"></div>`.
Table data lives in sibling `tables[]` (`GeneralTable`, `kind: 'general'`) — contracts never parse
description HTML. Save always prunes `tables[]` to embed ids via `extractTableEmbedIds`
(`pruneSpellTablesToDescriptionEmbeds`); read-only `RichTextWithTables` never renders unreferenced
tables. Authoring: Description field with `tables: true` + `SpellDescriptionTablesField` host.
v1 does not sync editor undo with `tables[]` dirty state.

---

## Skill ↔ class association

Class is the **single writer** for starting skill proficiency choices:

| Field                                                  | Location                  | Role                                                                      |
| ------------------------------------------------------ | ------------------------- | ------------------------------------------------------------------------- |
| **`proficiencies.skills.items`**                       | `class.proficiencies`     | Auto-granted skill proficiencies (fixed grants at class creation).        |
| **`characterCreation.proficiencies.skills.choices[]`** | `class.characterCreation` | Player skill picks at class creation (`choose` + `from` pool per choice). |

### Write paths

- **Class form — Proficiencies tab** — edits auto-granted skills via `proficiencies.skills.items` chips.
- **Class form — Character creation tab** — edits the first skill choice (`choices[0]` only until multi-package UI ships): choose count + `from` chips. Ephemeral empty defaults are omitted on save when not meaningful (`choose > 0` and `from` non-empty).
- **Skill form** — no class association fields; authoring lives on the class.

### Read paths

- **Skill detail** — **Class skill choices** via `classesOfferingSkillChoice()` (inverse scan of class `characterCreation.proficiencies.skills.choices`; registry `class_skill_proficiency_choice`, inverse read-only).
- **Class detail** — **Proficiency Choices** section via `classSkillChoiceDisplaySummary()` / `skillSlugsFromClassChoices()` (`choose` from the first meaningful package).
- **`GET …/content/classes`** — returns stored class shape; no skill-list derivation at read time.

Helpers: `skillSlugsFromClassChoices`, `classSkillChoiceDisplaySummary`, `classesOfferingSkillChoice`. Projection registry → [cross-content-relationships.md](./cross-content-relationships.md).

### Known gaps (revisit later)

- **First choice only in dashboard** — form binds `choices[0]`; multi-package skill choices deferred.
- **Skill slugs in choice pools** — same cross-catalog slug-ref risk as `spell.classIds` (see [Known gaps](#known-gaps-revisit-later)).
- **DM “allow any skill” override** — deferred.

---
