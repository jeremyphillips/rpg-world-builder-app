# Character builder copy layers

How user-facing strings are sourced in the character builder. Heritage and optional
subclass selection on Class share the same three-layer pattern.

Resolver catalog: [character-builder-resolvers.md](../../../packages/contracts/docs/character-builder-resolvers.md).
Message conventions: [validation-messages.md](../../../packages/contracts/docs/validation-messages.md).
Rules vocabulary (layer 1): [vocabulary.md](../../../docs/vocabulary.md).

## Three layers (do not mix)

| Layer                       | Owns                                        | Heritage example                             | Home                                                          |
| --------------------------- | ------------------------------------------- | -------------------------------------------- | ------------------------------------------------------------- |
| **1 — Rules vocabulary**    | Campaign-customizable reference option sets | Creature type, language labels               | `docs/vocabulary.md`, `features/vocabulary/`                  |
| **2 — Content / ChoiceSet** | DM-authored rules-facing names              | `Elven Lineage`, `Giant Ancestry`, `Drow`    | Catalog → `resolve*ChoiceSets()`                              |
| **3 — Builder UI copy**     | Workflow chrome (status, helpers, change)   | `Elven Lineage (optional)`, `Change lineage` | `characterBuilderDependentChoiceMessages` in `@rpg/contracts` |

**Display vocabulary** covers grant summaries and stat rows. The species
details sheet and heritage cards share the species display vocabulary and
resolve spell references through the loaded builder catalog index.

Keep `heritage` and `subclass` as domain identifiers. Authored names supply display text.

## Decision checklist

When adding a string:

1. Campaign-customizable rules option? → Layer 1 (rules vocabulary)
2. DM-authored content name? → Layer 2 (`choiceSet.label` / catalog field)
3. Builder workflow chrome? → Layer 3 (`characterBuilder*Messages` or dashboard formatters)
4. Varies per species/class in catalog copy? → Use the authored group and its action wording in shared messages
5. Internal code concept? → Use contracts domain term (`heritage`, `subclass`)

## Heritage copy contract (reference)

Use `resolveBuilderHeritageLabels` with the playable choice label or visible species group.
Trim the authored name. Use it in full for headings and loss groups. For actions,
shorten only a complete final word Lineage, Ancestry or Legacy to its lowercase form.
Keep other names intact. Use Heritage and heritage only when the name is unavailable.

A parent change reports the original group, such as Elven Lineage, and the lost option once.
Direct removal with collateral loss reads “Remove High Elf?” with Cancel and Remove lineage.
Replacement reads “Change lineage to Wood Elf?” with Keep High Elf when safe, otherwise Cancel.
Omission is valid. Removing a child alone needs no warning.

Catalog: `characterBuilderDependentChoiceMessages` in
`packages/contracts/src/rpg/runtime/character-builder/messages/character-builder-dependent-choice-messages.ts`.

Dashboard formatters in `lib/builder-parent-choice-status.lib.ts` and
`lib/builder-dependent-choice.lib.ts` assemble view models via `formatFieldMessage(...)`;
they do not own raw English strings.

Domain kinds: `DEPENDENT_CHOICE_KINDS` (`heritage`, `subclass`).

## Proficiency choice presentation (reference)

Proficiency ChoiceSets carry generic `ChoiceSetProvenance` (`ownerKind`, `ownerLabel`,
`featureLabel`, `choiceLabel`). `resolveProficiencyChoicePresentation()` resolves block
heading, optional source line, and `headingSourceCoverage` (`owner` | `feature` |
`generic`). Show the source line only when the heading does not already encode the owner.

| Coverage  | Heading examples                         | Source line                     |
| --------- | ---------------------------------------- | ------------------------------- |
| `owner`   | `Rogue Skills`, `Origin Languages`       | omitted                         |
| `feature` | `Skillful`, `Primal Aptitude`            | `Human species trait`, subclass |
| `generic` | `Skill Proficiency`, unlabeled languages | shown when provenance is known  |

**Single choice set** — category owns progress, action, supporting copy, optional
provenance, and the selected collection. `formatProficiencySingleSetSupportingCopy()` folds
choice-set identity and meaningful pool constraint into the category subhead (and optional
`identityLine` when the heading does not describe eligibility).

**Multiple choice sets** — category owns aggregate progress and generic instruction; each
block owns heading, progress, action, provenance, pool eligibility, and its selected
collection.

| Surface           | Single set                           | Multi set                               |
| ----------------- | ------------------------------------ | --------------------------------------- |
| Category subhead  | `Choose 2 skills from Rogue Skills.` | `Choose skills from the options below.` |
| Identity line     | `Keen Senses` (constrained feature)  | per block heading                       |
| Block source line | `Human species trait` (feature)      | per block                               |
| Pool description  | absorbed into subhead when relevant  | `Choose from Perception, …` per block   |

Block order within a category: class → subclass → species → heritage → origin → feat →
ruleset → campaign (stable within kind).

## Adjacent builder copy patterns

### ChoiceSet drawer headings and Add/Edit actions

Drawer **headings** stay stable and resolve from `formatChoiceSetDrawerHeading(choiceType)`
in `@rpg/contracts` (e.g. `Choose skill proficiency`, `Choose cantrip`, `Choose equipment`).
They do not flip to Add/Edit when a choice set is full.

Shared catalog chrome (search, sort, choose, add, empty states) comes from
`formatCatalogPickerCopy(catalogNounFromContentType(...) | catalogNounFromTerm(...))`.
Pass `overrides` only when the sentence is not a noun template — descriptions,
articles, and empty-state verbs such as “match this view.” Choice-set headings stay on
`formatChoiceSetDrawerHeading`.

Inline step actions and drawer **triggers** use `CHOICE_SET_DRAWER_LABELS` in
`lib/choice-sets/selection-counter.lib.ts` — Add vs Edit (proficiencies/languages) or Add vs
Manage (spells). Proficiency and language grants use `BUILDER_GRANT_EDIT_ACTION_LABEL` (`Edit`)
when full.

Per-card “Chosen from …” provenance on selected rows is intentionally omitted — section
headers and supporting copy provide enough context.

The `drawerLabelsForChoiceSet` fallback (`Manage ${choiceSet.label.toLowerCase()}`) is a
**legacy escape hatch only**. Add explicit map entries for new choice types instead of
deriving manage copy from rules-facing `choiceSet.label`. That call site is on the
`vocab-copy-drift.test.ts` ratchet.

### Species / class step sheet actions

Species and class option-sheet affordances (`Select species`, `Select class`, `Selected`
badge, shared card chrome `Details` / `Select` / `Retry`, and repair announcements) live in
`characterBuilderStepSelectionMessages` (`messages/character-builder-step-selection-messages.ts`).
Parent comparison and empty-pool strings derive `classes` / `species` nouns via
`getContentTypeSentenceForm`. Optional subclass chrome derives from `CLASS_SUBCLASS_TERM`
helpers (`getClassSubclassSentenceForm`, `getClassSubclassOptionalHeading`, …) — not from
`CONTENT_TYPE_TERMS`. Class child Select / Change / overflow Remove use
`selectChildWithAction`, `changeChildWithAction`, and `removeChildWithAction` with the
subclass sentence form; direct Remove uses `removeDirect`. Species child actions use the same
child templates with `resolveBuilderHeritageLabels().action`. Dashboard step components format
via `formatFieldMessage(...)` — do not reintroduce inline constants.

### Spell picker casting-time filters

Spell picker mechanics filters derive unit labels from `CASTING_TIME_UNIT_ENTRIES`
(`getCastingTimeUnitLabel`) plus duration for minute/hour buckets — do not duplicate
hardcoded casting-time strings in dashboard picker libs.

## Chrome-variant ownership watchlist

Promote strings into `characterBuilderChromeMessages` (variant-keyed) when a second
consumer needs the same route-independent shell copy. Current variant-specific catalogs:

| Variant                  | Owns                                   |
| ------------------------ | -------------------------------------- |
| `standalone_pc`          | PC create/review/draft-restore chrome  |
| `campaign_npc`           | NPC create/review/draft-restore chrome |
| `campaign_onboarding_pc` | Campaign character onboarding chrome   |

Do **not** fold variant-specific copy into cross-step catalogs (`characterBuilderStepSelectionMessages`,
`characterBuilderDependentChoiceMessages`) — those are variant-agnostic workflow strings.

## Related docs

- [character-builder.md](character-builder.md) — dashboard integration overview
- [validation-messages.md](../../../packages/contracts/docs/validation-messages.md) — `defineMessage` conventions
- [vocabulary.md](../../../docs/vocabulary.md) — rules vocabulary (layer 1)
