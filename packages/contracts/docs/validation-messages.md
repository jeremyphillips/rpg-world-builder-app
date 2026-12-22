# Validation messages

User-facing validation copy is defined once in `@rpg/contracts` and formatted by
the frontend. Every message is a `defineMessage` definition — a stable id plus
an English formatter — so copy is testable, greppable, and ready for a future
locale catalog keyed by id.

**Form placeholders and constraint hints** (`Choose …`, choice-count phrases) live
in `@rpg/contracts/form-copy` — not in this file. Compact unset presentation
(`—` for digit-sized selects) is owned by `@rpg/ui` (`resolveFieldPlaceholder`).
See [packages/ui/docs/forms.md](../../ui/docs/forms.md#field-copy--placeholders-and-instructions).
Import linguistic helpers from `@rpg/contracts` (root barrel) or
`@rpg/contracts/form-copy`; `@rpg/contracts/validation` exports tier-1 message
definitions only.

## The three tiers

```mermaid
flowchart LR
    tier1["Tier 1: global defaults<br/>src/validation/messages.ts"] --> errorMap["Field-aware error map<br/>@rpg/ui/form makeResolver"]
    tier2["Tier 2: domain catalogs<br/>e.g. primitives/level/level-messages.ts"] --> refine["refine / superRefine<br/>(message baked into issue)"]
    tier3["Tier 3: form overrides<br/>dashboard lib modules"] --> refine
    errorMap --> rhf["react-hook-form errors"]
    refine --> rhf
```

| Tier                | What                                                                                                                                                                                                  | Where                                                                                                                                                                      | Example                                       |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| 1 — Global defaults | Boilerplate for required/min/max/integer/options/items. Schemas stay message-free (`z.number().int().min(1)`); the form layer's error map formats raw Zod issues with the field's configured `label`. | `src/validation/messages.ts` (`fieldValidationMessages`)                                                                                                                   | `Level must be at least 1.`                   |
| 2 — Domain catalogs | Cross-field domain rules shared across schemas and apps. Messages are baked into `ctx.addIssue` / `.refine` at parse time.                                                                            | Co-located with the domain, e.g. `rpg/primitives/level/level-messages.ts` (`levelValidationMessages`), `rpg/content/xp-progression.ts` (`xpProgressionValidationMessages`) | `Level 5 is not covered by any tier.`         |
| 3 — Form overrides  | Rules specific to one form's shape. Same `defineMessage` primitive, defined next to the form schema in the app.                                                                                       | Dashboard `lib/` modules, e.g. `starting-wealth-form-fields.ts` (`startingWealthValidationMessages`)                                                                       | `Bonus gold rolls must use a multiplier (×).` |

Precedence is automatic: Zod only consults the tier-1 error map for issues that
have no message of their own, so tier-2/3 messages set via `.refine` /
`superRefine` always win. Unregistered paths still receive unlabeled catalog
copy (`This field` / `item`) — UI parse paths never surface Zod's English
defaults.

Ability score schemas bake `abilityValidationMessages.scoreOutOfRange` onto
`.min` / `.max` so narrow score controls show compact range copy such as
`Must be 1–20.` instead of labeled min/max sentences.

## Defining messages

```ts
import { defineMessage } from '@rpg/contracts' // or '../validation/define-message' in-package

export const levelValidationMessages = {
  rangeGap: defineMessage<{ level: number }>(
    'validation.level.rangeGap',
    ({ level }) => `Level ${level} is not covered by any tier.`,
  ),
  invertedRange: defineMessage(
    'validation.level.invertedRange',
    () => 'Max level must be at least the min level.',
  ),
}

levelValidationMessages.rangeGap({ level: 5 }) // 'Level 5 is not covered by any tier.'
levelValidationMessages.rangeGap.id // 'validation.level.rangeGap'
```

Tests assert through the definition, never a literal:

```ts
expect(result.error.issues[0]?.message).toBe(levelValidationMessages.rangeGap({ level: 5 }))
```

## Display boundaries

`defineMessage()` catalog invocations return **transport** strings (structured encoding with a
leading null prefix). UI surfaces must decode to plain English once per pipeline via
`formatFieldMessage` — never render raw transport in labels, hints, or supporting lines.

| Consumer                                 | Decode at                                                |
| ---------------------------------------- | -------------------------------------------------------- |
| Form field errors                        | `resolveFieldErrorMessage` (`@rpg/ui/form`)              |
| Character builder alerts and step frames | `formatFieldMessage` at render or init                   |
| Content acquisition add menus            | `formatFieldMessage` in `toAcquisitionDropdownItem` only |

Acquisition policy layers (`resolveAcquisitionAvailability`, domain eligibility helpers) may carry
transport on `AcquisitionOption` message fields. Producers pass catalog output or plain constants;
only the acquisition→dropdown adapter decodes before `ButtonDropdownItem` / `InteractiveListRow`.

Malformed transport (invalid prefix payload) follows `formatFieldMessage` passthrough: the raw
string is returned unchanged.

### Acquisition display regression helpers

Content acquisition tests import `expectPlainDisplayCopy` and
`expectAcquisitionDropdownItemDisplayCopy` from
[`apps/dashboard/src/test/expect-plain-display-copy.ts`](../../../apps/dashboard/src/test/expect-plain-display-copy.ts).
Use them when asserting `ButtonDropdownItem.disabledReason` / `metadata` or rendered menu copy so
encoded transport (`\x00` prefix, `{"f":…}` payloads, validation ids) cannot reach UI undetected.

## Domain-rule messages — new vs legacy

**Default for new work:** reusable **domain-rule** messages (validation failures, occurrence
limits, prerequisite failures, eligibility shared across apps) **must** use `defineMessage` in the
appropriate tier-2 catalog (`packages/contracts`) or tier-3 form module (dashboard `lib/`).

**Stays outside catalogs:** labels, hints, placeholders (`form-copy`), acquisition ready
descriptions (`*_ENTRIES.description`), rules-facing generated prose, generic empty states,
host workflow filler, operational/API errors — unless they encode a **reusable cross-pipeline rule**.

### Legacy disposition (five classes)

| Class                        | Meaning                                       | New code allowed?                            | When to migrate                          |
| ---------------------------- | --------------------------------------------- | -------------------------------------------- | ---------------------------------------- |
| **1 — Canonical catalog**    | Already `defineMessage`                       | Extend catalog only                          | —                                        |
| **2 — Legacy shared plain**  | One `*_MESSAGE` for refine + acquisition      | **No new plain rule constants** in contracts | Phase 10 pilot / Phase 12 when scheduled |
| **3 — Duplicated or ad hoc** | Inline literal or second export for same rule | **Forbidden** — fix or catalog               | Immediate                                |
| **4 — Presentation copy**    | Readiness / host UX                           | Plain in dashboard or `@rpg/ui`              | Do not catalog                           |
| **5 — External/API text**    | Wire compares raw issue strings               | Review before transport change               | Compatibility audit with migration       |

Shared plain SSOT is **not** permission to add more plain rule constants. Convention migration
(moving class-2 plain to catalogs) is for **stable ids and transport**, not because plain shared
copy is automatically duplicate authority.

**Inventory:** actionable families, policy owners, and phase disposition →
[domain-message-inventory.md](./domain-message-inventory.md).

## Agent checklist — new domain-rule message

1. Locate **policy owner** (existing function — do not duplicate policy).
2. Locate or create **domain `*-messages.ts` catalog** (contracts tier 2; dashboard tier 3 if form-only).
3. Classify message: **domain rule** vs **presentation** (class 4).
4. Add `defineMessage` with `validation.<scope>.<rule>` id; parameterize when wording varies.
5. Wire **validation**: `addCustomRefinementIssue(ctx, catalog.rule(…), path)` or equivalent refine.
6. Wire **acquisition** (if applicable): `availability.message: catalog.rule(…)` — transport allowed.
7. Confirm **display boundary**: `resolveFieldErrorMessage`, `toAcquisitionDropdownItem`, or alert `formatFieldMessage`.
8. **Tests:** refine asserts **transport** (`expect(issue.message).toBe(catalog.rule())`); UI/acquisition asserts **display** (`formatFieldMessage` or rendered copy).
9. Remove superseded plain export when replacing legacy (same PR as consumer updates).
10. Update [export-surface.snapshot.json](../src/export-surface.snapshot.json) when public API changes.

Reviewers: classify message drift as SSOT problem **D** per
[architecture-ssot.md](../../../docs/architecture-ssot.md#four-prevention-problems).

## Draft vs publish contract families

Catalog content types expose parallel Zod schema families keyed by
`ContentValidationIntent` (`draft` | `publish`):

| Family           | Suffix / helper                                                 | When used                                            |
| ---------------- | --------------------------------------------------------------- | ---------------------------------------------------- |
| Draft body       | `*BodyDraftSchema`, `draftAuthoredContentBodySchema(typeLabel)` | Save Draft, edit-save on `status: 'draft'`           |
| Publish body     | `*BodySchema` (existing)                                        | Publish, edit-save on `status: 'published'`, promote |
| Draft wire DTO   | `create*DraftInputSchema` via `createDraftInputSchema`          | API/dashboard draft saves                            |
| Publish wire DTO | `create*InputSchema` via `createPublishInputSchema`             | API/dashboard publish saves                          |
| Draft stored     | `*DraftStoredSchema` via `draftStoredSchema`                    | Post-write parse for draft entities                  |

Draft bodies apply `formatUntitledContentName` when `name` is blank. Publish-only
`superRefine` hooks and `validateBeforeWrite` run only on the publish path. Types
without draft siblings fall back to publish schemas until their rollout phase.

### Multiattack semantic validation (publish-only)

Draft saves validate Multiattack **shape** (Zod draft unions, optional fields, normalization)
but **not** cross-row semantics: dangling `actionId`s, use/replacement budgets, redundant
choices, eligibility, or `afterUsingActionId` resolution. Those rules live in
`refinePublishedMultiattack` and run only when `refineMultiattackReferences` receives
`{ published: true }`. Incomplete or inconsistent Multiattack graphs may persist on draft
autosave until the author repairs them or publish fails.

Regression coverage: `content/monster/action/multiattack/__tests__/draft-publish.test.ts`.
Authoring UX relies on dashboard preview, advisories, and publish errors keyed by Zod
paths (for example `actions.{n}.steps.{m}.actionId`).

**Follow-up (separate audit):** Legendary `action-reference` rows still refine missing
`actionIds` on draft; Multiattack and Parry follow-ups do not. Harmonizing those policies
is out of scope for the Multiattack editor rollout.

**Dashboard form layer:** optional vocab fields on draft form schemas must use
`draftOptionalSelect` (see
[`apps/dashboard/docs/form-lib-conventions.md`](../../../apps/dashboard/docs/form-lib-conventions.md#draft-form-schemas-and-select-fields))
because `select` / single `chips` controls submit `''` before `toInput` runs.
Contract/API draft schemas do not need this — they never see the UI sentinel.

## Naming conventions

| Thing          | Convention                                                                                          | Example                                  |
| -------------- | --------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| Message id     | `validation.<scope>.<rule>` (camelCase segments)                                                    | `validation.level.rangeOverlap`          |
| Catalog const  | `<scope>ValidationMessages`                                                                         | `levelValidationMessages`                |
| File           | `<domain>-messages.ts` next to the domain module; small domains may keep an in-file section instead | `rpg/primitives/level/level-messages.ts` |
| Global catalog | `fieldValidationMessages` in `src/validation/messages.ts`                                           | —                                        |

| Catalog const                                    | Scope prefix                                    | Owns                                                                 |
| ------------------------------------------------ | ----------------------------------------------- | -------------------------------------------------------------------- |
| `levelValidationMessages`                        | `validation.level.*`                            | Level bounds, tables, campaign max (`overCampaignMax`)               |
| `characterValidationMessages`                    | `validation.character.*`                        | Valid character data (duplicate class, proficiency targets, sources) |
| `characterBuilderValidationMessages`             | `validation.characterBuilder.*`                 | Builder workflow copy (incomplete steps, pending draft choices)      |
| `characterBuilderDependentChoiceMessages`        | `validation.characterBuilder.dependentChoice.*` | Inline dependent-choice workflow copy (heritage, subclass)           |
| `featValidationMessages`                         | `validation.feat.*`                             | Feat persisted business rules                                        |
| `monsterActionOccurrenceMessages`                | `validation.monsterActionOccurrence.*`          | Monster action singleton / duplicate occurrence rules                |
| `requirementEditorValidationMessages`            | `validation.requirementEditor.*`                | Prerequisite builder UI state (dashboard)                            |
| `speciesCharacterCreationValidationMessages`     | `validation.speciesCharacterCreation.*`         | Persisted species creation domain                                    |
| `speciesCharacterCreationFormValidationMessages` | `validation.speciesCharacterCreationForm.*`     | Species creation form-only rules (dashboard)                         |

Future `validation.requirement.*` holds persisted requirement-expression rules when
`requirement-expression.ts` gains `superRefine` validation; editor-only rules stay in
`validation.requirementEditor.*`.

### Character validation catalogs

**Base catalog (tier 2):** `characterValidationMessages` in
`rpg/runtime/character/sheet/character-messages.ts` — rules describing valid character data,
not a specific UI surface. First consumers live under `runtime/character/`, but ids use
`validation.character.*` so builder, sheet, level-up, and import flows can reuse the copy.

**Dependency direction:** surface-specific catalogs may import and reuse
`characterValidationMessages`; the base catalog must not depend on builder, sheet, or
level-up concepts.

**Surface catalogs:** `characterBuilderValidationMessages` in
`rpg/runtime/character-builder/messages/character-builder-messages.ts` — builder workflow/state
copy (incomplete steps, pending draft choices). It may reuse `characterValidationMessages`;
the base catalog must not depend on it.

Spell ChoiceSet validation (BENCH-089) adds spell-specific ids alongside the generic
`choiceSetUnsatisfied` / `choiceSetTooMany` pair:

| Id                                                                      | When                                                               |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `validation.characterBuilder.chooseCantrips`                            | Required cantrip ChoiceSet below `min`                             |
| `validation.characterBuilder.chooseSpells`                              | Required spell ChoiceSet below `min`                               |
| `validation.characterBuilder.removeCantrips`                            | Cantrip ChoiceSet above `max`                                      |
| `validation.characterBuilder.removeSpells`                              | Spell ChoiceSet above `max`                                        |
| `validation.characterBuilder.spellNoLongerAvailable`                    | Selected spell id not in re-derived options                        |
| `validation.characterBuilder.spellNotSelectableAtLevel`                 | Selected spell exists but exceeds `maxSelectableSpellLevel`        |
| `validation.characterBuilder.speciesRequiredForLanguageRecommendations` | Language ChoiceSet visible but no species selected (affinity hint) |

**Builder step readiness** (`characterBuilderStepReadinessMessages` in
`messages/character-builder-messages.ts`) — empty/default/blocked copy for Equipment,
Spells, and Proficiencies. Ids use `validation.characterBuilder.readiness.*`
(e.g. `equipmentBlockedNoClass`, `spellsNotApplicableNoSpellcasting`,
`proficienciesBlockedNoClassHelper`). Parameterized messages accept `className`
and/or `level`. Blocked copy uses the grammar `Choose a class to see …`.

**Proficiency choice empty** (`characterBuilderProficiencyChoiceEmptyMessages`) —
section-level empty copy keyed by `choiceType` (e.g. `No languages chosen yet.`).
Formatted via `formatProficiencyChoiceEmptyMessage`. Readiness copy is distinct
from validation issues; see
[character-builder-resolvers.md](character-builder-resolvers.md#builder-step-readiness-bench-120).

**Dependent choice** (`characterBuilderDependentChoiceMessages` in
`messages/character-builder-dependent-choice-messages.ts`) — inline parent→dependent workflow
copy for species heritage and future subclass steps. Ids use
`validation.characterBuilder.dependentChoice.*` (e.g. `requiredStatus`, `helperText`,
`changeHeritage`, `parentChoiceRequired`, `optionSelected`). Domain kinds live in
`DEPENDENT_CHOICE_KINDS` (`heritage`, `subclass`). Dashboard formatters in
`builder-parent-choice-status.lib.ts` and `builder-dependent-choice.lib.ts` call
`formatFieldMessage(...)` — see
[character-builder-copy.md](../../../apps/dashboard/docs/character-builder-copy.md).

#### Build advisories vs validation issues

`CharacterBuildValidationIssue` always **blocks** (step submit, final submit, finalize).
`CharacterBuildAdvisory` (`rpg/character-builder/build-advisory.ts`) is a **non-blocking**
consequence of a valid build. Examples: `equipment_not_proficient` for owned weapons, armor,
or shields the assembled proficiencies do not cover, and
`equipment_ability_score_requirement_unmet` for owned equipment whose
`abilityScoreRequirements` exceed the draft's known scores. Create is still allowed after the user
confirms "Create character anyway" / "Create NPC anyway"
(`getCharacterBuildCreateWithWarningsMessages(characterKind)`).

- **Shape:** a `code`-discriminated union; each member carries only typed facts (no stored
  prose, severity, or key).
- **Copy:** derived at render time by `resolveCharacterBuildAdvisoryMessage` from
  `characterBuilderAdvisoryMessages` (`validation.characterBuilderAdvisory.*`).
  `resolveEquipmentNotProficientMessage` is the only player-facing proficiency sentence.
  Owned cards use it as a warning. Selection rows show the short
  `resolveEquipmentNotProficientShortLabel` badge ("Not proficient") and keep the sentence
  as supplemental `title` detail. The ability-score advisory message is the detail grammar
  from `formatUnmetAbilityScoreRequirementsDetail`: "Requires STR 15; character has STR 12."
  Multiple unmet minimums are joined in `ABILITY_IDS` order. The selection-row badge label is
  the short "Requires STR 15".
- **Source of facts:** `resolveCharacterBuildAdvisoriesForDraft` evaluates the loadout
  finalize persists. Proficiency subjects also include pending explicit purchases (picker or
  manual) that are still on the draft because no starting option has funded them. Those
  purchases stay out of resolved inventory. The resolver returns `[]` when the loadout
  cannot resolve a class, so incomplete builds never produce false positives. Both equipment
  rules share that owned-subject projection (`projectEquipmentAdvisorySubjectIds`). The
  ability rule skips abilities with no score yet.
- **Dedupe / order:** deduped by `characterBuildAdvisoryKey`, ordered by
  `CHARACTER_BUILD_ADVISORY_CODE_ORDER`, then a per-code comparator.
- **Adding a code:** add a union member, a message case, a key case, an entry in
  `CHARACTER_BUILD_ADVISORY_CODE_ORDER`, and a rule in `ADVISORY_RULES`. Create flows, the
  confirm dialog, and row lookups need no change.

`CharacterBuildPreview.warnings` stays separate: preview-fidelity notes ("not reflected in
preview"), shown alongside advisories on Review but never gating create.

**Future surface catalogs** (add only when those UI flows ship):

| Catalog const                          | Scope prefix                      | Owns                                                                  |
| -------------------------------------- | --------------------------------- | --------------------------------------------------------------------- |
| `characterSheetFormValidationMessages` | `validation.characterSheetForm.*` | Sheet editor workflow copy (unsaved edits, sheet-specific sequencing) |
| `characterLevelUpValidationMessages`   | `validation.characterLevelUp.*`   | Level-up wizard workflow copy (sequencing, pending choices)           |

Species level-limit forms use `levelValidationMessages.overCampaignMax` for campaign-cap
violations; the form-only “required when limit enabled” rule stays in
`speciesCharacterCreationFormValidationMessages` (tier 3).

## Copy style

- Full sentences, sentence case, trailing period.
- Lead with the field label or the subject: `{label} must be at least {min}.`
- **Choose** — pick one or more values from available options: `Choose a rarity.` /
  `Choose at least one tool.`
- **Enter** — typed text/number values: `Enter a valid email address.`
- **Add** / **Remove** — repeatable array containers and collection actions:
  `Add at least one wealth tier.`
- **Select** — reserve for UI-selection mechanics (table rows, bulk selection,
  card pickers) — not default choice-field validation or placeholders.
- Multi-select count copy shares `choiceCountPhrase` in `messages.ts` for
  validation messages and form-layer constraint hints.
- Interpolate concrete values (levels, caps, labels) rather than restating the rule
  abstractly.
- **Stand alone outside tab/panel context** — messages must make sense on a tab
  trigger or summary line without the surrounding panel (so TabbedForm indicators
  can reuse them later without rewrites).
- Label helpers for interpolation live in `src/validation/messages.ts`:
  `midSentenceLabel` (lowercase unless initialism), `withArticle` (`a`/`an`),
  `singularizeLabel` (`Wealth tiers` → `Wealth tier`).

## Copy helpers

Small sentence-shape helpers live beside the label helpers in
`src/validation/messages.ts`. They format copy only — message ids and domain
ownership stay in each catalog's `defineMessage` definitions.

| Helper                                            | Shape                                        | Param conventions                                                                    |
| ------------------------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------ |
| `requiredWhenCopy(subjectLabel, conditionClause)` | `{subject} is required when {clause}.`       | `conditionClause` is lowercase, no leading "when", no trailing punctuation           |
| `betweenCopy(subjectLabel, min, max)`             | `{subject} must be between {min} and {max}.` | Prefer concrete numbers when known; strings are for bounds not fixed at message time |

**Decision standard:** domain-specific message ids + small copy helpers first;
extract a primitive/shared catalog only after the same rule appears in a second
domain with identical copy. Do not contort copy to fit a helper — if "for",
"unless", or action-oriented wording reads better (`Choose a source, or set the
source kind to manual.`), keep the message domain-specific.

**Non-recommendations** (from BENCH-067 analysis — one helper per shape, no
shared primitive ids):

| Shape                                | Why not                                                                                                                                                      |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Exclusivity (`Choose either A or B`) | Only character proficiencies today; keep `exclusiveEitherCopy` private in `character-messages.ts` until a second domain needs it                             |
| Duplicate / already used             | Tier-1 `duplicateItem` covers the common case; domain rules need specific subjects                                                                           |
| At-least-one / add-one               | Tier-1 `minItems` and action-led "Add …" copy fit repeatable array containers; multi-select uses `minSelections` / `choiceCountPhrase` ("Choose at least …") |
| Only-applies-to / unless             | Condition clauses vary too much (`for`, `when`, `unless`) for a single template                                                                              |

Example adoption (ids unchanged):

```ts
import { betweenCopy, requiredWhenCopy } from '@rpg/contracts'

materialDescriptionRequired: defineMessage(
  'validation.spell.materialDescriptionRequired',
  () => requiredWhenCopy('Material description', 'the material component is selected'),
),

outOfBounds: defineMessage<{ maxLevel: number }>(
  'validation.level.outOfBounds',
  ({ maxLevel }) => betweenCopy('Level', 1, maxLevel),
),
```

Intentionally **not** adopting helpers: `selectionSourceIdRequired` (action copy),
`extendedTierNameRequired` / `extendedMaxLevelRequired` ("for", not "when"),
`overCampaignMax` (shared domain concept with its own id and summary variant).

## Tier 1: how the error map picks a message

The form layer (`makeFieldErrorMap` in `@rpg/ui/form`) walks the form's
`fields` config into a path registry (concrete array indexes and `*` keys both
resolve; composite subpaths resolve to the owning field) and formats by issue
code and field category:

| Issue                                   | Field category          | Message                                                            |
| --------------------------------------- | ----------------------- | ------------------------------------------------------------------ |
| `invalid_type` (missing)                | text / boolean / number | `{label} is required.`                                             |
| `invalid_type` (missing)                | choice                  | `Choose {a label}.`                                                |
| `invalid_type` (missing)                | multi                   | `Choose at least one {item label}.`                                |
| `invalid_type` expected `int`           | number                  | `{label} must be a whole number.`                                  |
| `too_small` string min 1                | text                    | `{label} is required.`                                             |
| `too_small` string min > 1              | text                    | `{label} must be at least {min} characters.`                       |
| `too_small` / `too_big` number          | number                  | `{label} must be at least {min}.` / `{label} cannot exceed {max}.` |
| `too_small` array                       | multi                   | `Choose at least one {item label}.` (label singularized)           |
| `too_small` array min > 1               | multi                   | `Choose at least {min} {items label}.`                             |
| `too_big` array                         | multi                   | `Choose up to {max} {items label}.`                                |
| `too_small` / `too_big` array `exact`   | multi                   | `Choose {n} {items label}.`                                        |
| `too_small` array                       | array container         | `Add at least one {item label}.` (label singularized)              |
| `invalid_value` / `invalid_union` empty | choice                  | `Choose {a label}.`                                                |
| `invalid_value` / `invalid_union` empty | multi                   | `Choose at least one {item label}.`                                |
| `invalid_value` / `invalid_union` empty | text / number / boolean | `{label} is required.`                                             |
| `invalid_value` / `invalid_union` other | choice / multi          | `Choose a valid {label}.`                                          |
| `invalid_value` / `invalid_union` other | text / number / boolean | `{label} has an invalid value.`                                    |
| `invalid_format` `email`                | any                     | `Enter a valid email address.`                                     |
| `invalid_format` `url`                  | any                     | `Enter a valid URL.`                                               |
| `invalid_format` `regex` on `slug`      | text                    | `Use lowercase letters, numbers, and hyphens only.`                |
| `invalid_format` other                  | any                     | `{label} has an invalid format.`                                   |
| `too_small` / `too_big` other origins   | any                     | `{label} is too small.` / `{label} is too large.`                  |
| `too_small` / `too_big` array `exact`   | array container         | `Add exactly {n} {items label}.`                                   |
| registered path, unhandled code         | any                     | `{label} is invalid.` (catch-all safety net)                       |

Unregistered paths use the same formatters with unlabeled fallbacks
(`This field is required.`, `Add at least one item.`, `Enter a valid number.`).
Categories cover
every `FieldType` (chips/combobox split on `multiple`, `chooseFromChips`
registers both the chip path and the count path, `levelRange` registers the
min/max names, `editableGrid` registers each column key, `diceFormula` registers
count/faces/modifier/currency subpaths, `slot` fields register by name, arrays
register their `legend` with `itemLabel` derived from `itemHeader` when present).

## Adding a new domain catalog

Follow the [agent checklist](#agent-checklist-new-domain-rule-message). In short:

1. Create `<domain>-messages.ts` beside the schema module (tier 2) or a catalog
   const in the form's `lib/` module (tier 3).
2. Define messages with `defineMessage` using `validation.<scope>.<rule>` ids.
3. Reference the catalog in `.refine` / `superRefine` — never inline literals for reusable rules.
4. Assert messages in tests through the catalog (transport); decode at display adapters when asserting UI.
5. Re-export from the layer barrel (contracts) so apps share the copy.
6. Record disposition in [domain-message-inventory.md](./domain-message-inventory.md) when introducing a new cross-pipeline family.

## Verification

Form tests use `@rpg/ui/form/test-utils` (`assertRegistryCoverage`,
`assertFieldPathsRegistered`, `assertInvalidSubmitUsesRefinedMessages`,
`expectNoDefaultZodMessages`) so live forms never surface raw Zod copy. See
[packages/ui/docs/forms.md](../../ui/docs/forms.md) and
[apps/dashboard/docs/form-lib-conventions.md](../../../apps/dashboard/docs/form-lib-conventions.md).

## Deferred gap list

Items intentionally outside the live-form verification sweep (Phase 4). Catalog
them before the UI that surfaces the errors ships.

### TabbedForm shell UX

**Status:** implemented in `@rpg/ui` `TabbedForm` — tab count badges, auto-switch/focus on
failed submit, and footer summary with Review actions. Schema/message modules for the four
TabbedForm surfaces (campaign settings, species, class, spell) remain verified separately.

Shell behaviour is documented in
[packages/ui/docs/forms.md](../../ui/docs/forms.md#tabbedform). **Copy rule for
authors:** messages in TabbedForm-backed schemas must stand alone outside their
tab/panel context (see [Copy style](#copy-style)) so they can be reused on tab
triggers and in the footer summary without rewrites.

### Non-form schemas

Schemas that validate API payloads, runtime state, or internal tooling — not
bound to a `<Form>` / `WizardStepForm` / `TabbedForm` field config. Most issues
are developer- or server-facing; migrate to `defineMessage` catalogs when a
user-facing surface appears.

| Module                                                                  | Inline / hardcoded copy                                                      | When to catalog                      |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------ |
| `rpg/runtime/character-builder/progression/multiclassing-validation.ts` | Six eligibility strings (ability floor, species/class caps, campaign toggle) | Multiclass step in character builder |
| `dev-bench/code-ref.ts`                                                 | `lineEnd` ≥ `lineStart`                                                      | Dev Bench ticket editor              |
| `dev-bench/hex-color.ts`                                                | Hex format (`#RRGGBB`)                                                       | Dev Bench epic badge color           |
| `apps/api/src/env.ts`                                                   | `JWT_SECRET` min length (startup)                                            | Never — server config only           |
| `apps/api/src/features/dev-bench/bench-query.ts`                        | `bucket` / `status` mutual exclusion                                         | Dev Bench query validation (API)     |

### Equipment unified schema

**Status:** closed (BENCH-074) — kind-scoped form schemas
(`resolveEquipmentFormSchema`) match each family route's rendered fields.
`content-form-validation.test.ts` runs `assertRegistryCoverage` and
`assertInvalidSubmitUsesRefinedMessages` per `EQUIPMENT_KIND`. The unscoped hub
still uses flat `equipmentFormSchema` (no submit). Per-family `build*Input` /
`createEquipmentInputSchema.parse()` tests remain the submit-time domain contract.

### Future seams

Planned extensions to the message architecture — not started:

| Seam                        | Purpose                                                                                                          |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| API `{ id, params }` issues | Structured validation errors from the API that map to catalog ids + interpolation params (same ids as tier 2/3). |
| Locale registry             | Key `defineMessage` ids by locale; `formatFieldMessage` becomes locale-aware.                                    |
| `summaryMessage` variants   | Compact per-id formatters for tab triggers and inline indicators (full sentence remains the default).            |
