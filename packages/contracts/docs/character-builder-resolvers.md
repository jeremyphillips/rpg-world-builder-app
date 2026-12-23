# Character builder resolvers

Canonical catalog of resolver and assembly modules for the character builder engine.
The public import surface is `character-builder/index.ts` (re-exported via `@rpg/contracts`);
this document tracks the full internal layout, status, and promotion path.

Grant and sourced-contribution policy (active occurrence cohort, eligibility, application
dispositions) is owned by
[runtime-resolution-boundaries.md](runtime-resolution-boundaries.md) plus assembly modules
under `runtime/character-builder/assembly/`. Unlocked subclass feature grants (including always-prepared domain spells) enter the same
active grant cohort as class features via `subclassFeature` provenance on
`collectActiveCharacterGrants` / `assembleGrantedSpells`. Callers should use those cohort APIs
rather than traversing raw `grantGroups` on content rows.

**Layer boundaries and naming:** [runtime-resolution-boundaries.md](runtime-resolution-boundaries.md)

## Catalog consumption ownership

| Surface                    | Entry point                                          | Notes                                                                                        |
| -------------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Authoring form pickers     | `ctx.options.*.forReference()` / `forCampaignUse()`  | Definition fields and campaign-use metadata — not raw manager lists                          |
| Character-play pickers     | `resolvePlayableBuilderContent(context)`             | SSOT for playable policy **and** builder creation rules (creature type, spell/class linkage) |
| Finalize / step validation | `indexPlayableBuilderCatalog(context)`               | Indexes resolver output only — **not** an independent policy filter                          |
| Discovery / overview lists | `isContentVisibleToViewer` via API membership filter | Visibility only — never drives builder selectable sets                                       |

Do **not** use `forPlay()` alone on builder step surfaces — it applies playable policy
without creation rules. Do **not** validate play-scoped selections against raw
`indexCharacterBuildCatalog` output.

## Public API

| Export                                       | Module                                                                 | Purpose                                                                                                                                                                                                                                                                                                                                                                |
| -------------------------------------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `resolvePlayableBuilderContent`              | `preview/resolve-playable-builder-content.ts`                          | Character-play picker universe: campaign-eligible catalog rows filtered by `ContentPlayActor`, creature-type rules, and class-linked spells.                                                                                                                                                                                                                           |
| `resolveAvailableChoices`                    | `resolvers/registry/resolve-choices.ts`                                | Derives pending `ChoiceSet[]` from draft + catalog context.                                                                                                                                                                                                                                                                                                            |
| `resolveAutomaticNpcBuild`                   | `automatic/resolve-automatic-npc-build.ts`                             | Deterministic draft completion from a compact seed (Quick NPC, future presets). See [automatic-build-resolution.md](character-builder/automatic-build-resolution.md).                                                                                                                                                                                                  |
| `resolveSpellcastingProfile`                 | `resolvers/spellcasting/builder-spellcasting.ts`                       | Structural spellcasting facts for the Spells step from class-owned progression; null for non-casters.                                                                                                                                                                                                                                                                  |
| `resolveSpellStepApplicability`              | `resolvers/spellcasting/resolve-spell-step-applicability.ts`           | Spells-step blocked / notApplicable / applicable gate before choice checks.                                                                                                                                                                                                                                                                                            |
| `resolveBuilderStepReadiness`                | `readiness/step-readiness.ts`                                          | Derived readiness for Equipment, Spells, and Proficiencies empty/default UI.                                                                                                                                                                                                                                                                                           |
| `resolveSpellPickerItems`                    | `resolvers/spellcasting/resolve-spell-picker-items.ts`                 | Enriches spell ChoiceSet options into picker rows (`compactSummary`, `searchText`, selection state) for the spell drawer.                                                                                                                                                                                                                                              |
| `deriveEquipmentRecommendations`             | `equipment/picker/derive-equipment-recommendations.ts`                 | Tiered picker recommendations (essential/strong/compatible/neutral) with reasons; inference from `spellcasting.requiredGear` (essential, not level-gated), `focusKinds` (essential when spellcasting active, else strong), and `recommendedGear` (strong), plus authored `characterCreation.equipmentRecommendations` rules. Proficiency is compatibility, not a tier. |
| `deriveRecommendedLanguageIds`               | `resolvers/proficiency/derive-recommended-language-ids.ts`             | Species affinity ids intersected with a language ChoiceSet option pool.                                                                                                                                                                                                                                                                                                |
| `deriveEquipmentDraftEntries`                | `equipment/inventory/derive-equipment-draft-entries.ts`                | Package items minus removals plus draft purchases with selection sources.                                                                                                                                                                                                                                                                                              |
| `deriveEquipmentBudgetSummary`               | `equipment/starting/equipment-budget.ts`                               | Starting/spent/remaining wealth for the equipment picker.                                                                                                                                                                                                                                                                                                              |
| `resolveEquipmentPickerItems`                | `equipment/picker/resolve-equipment-picker-items.ts`                   | Annotates equipment rows with picker state (`purchaseAvailability` / `isWithinRemainingBudget`); excludes kinds outside `EQUIPMENT_PICKER_SUPPORTED_KINDS`. Dashboard enriches rows with assembled `SearchDocument`. Browse order: [content-ranking.md](character-builder/content-ranking.md).                                                                         |
| `EQUIPMENT_PICKER_SUPPORTED_KINDS`           | `equipment/inventory/equipment-picker-supported-kinds.ts`              | Allowlist of equipment kinds surfaced in the character builder picker (excludes vehicle + service).                                                                                                                                                                                                                                                                    |
| `resolveStartingEquipmentOptionSummaries`    | `equipment/starting/resolve-starting-equipment-option-summaries.ts`    | Package option card enrichment for the Equipment step.                                                                                                                                                                                                                                                                                                                 |
| `resolveProficiencyLinkedEquipmentGrant`     | `equipment/starting/resolve-proficiency-linked-equipment-grant.ts`     | Resolves `target.proficiency_choice` grants from proficiency ChoiceSet answers (`pending` / `invalid` / `resolved`).                                                                                                                                                                                                                                                   |
| `getUnresolvedStartingEquipmentDependencies` | `equipment/starting/get-unresolved-starting-equipment-dependencies.ts` | Lists upstream proficiency ChoiceSets blocking equipment-step completion.                                                                                                                                                                                                                                                                                              |
| `resolveSelectionSourceProvenance`           | `runtime/character/sheet/format-selection-source-label.ts`             | Resolves `CharacterSelectionSource` + catalog into structured provenance (`primaryLabel`, `ownerLabel`, `parentContext`). Single lookup model for all label densities.                                                                                                                                                                                                 |
| `formatSelectionSourceLabel`                 | `runtime/character/sheet/format-selection-source-label.ts`             | Legacy full-sentence provenance labels for equipment and proficiency rows (BENCH-118).                                                                                                                                                                                                                                                                                 |
| `formatCompactSelectionSourceLabel`          | `runtime/character/sheet/format-selection-source-label.ts`             | Compact density — class name, Origin, coarse content-type tokens. Used by proficiency granted-summary rows.                                                                                                                                                                                                                                                            |
| `formatStandardSelectionSourceLabel`         | `runtime/character/sheet/format-selection-source-label.ts`             | Standard density — `{ownerLabel} · {primaryLabel}` when both are known. Equipment/picker can migrate here later.                                                                                                                                                                                                                                                       |
| `formatGrantCardSelectionSourceLabel`        | `runtime/character/sheet/format-selection-source-label.ts`             | Grant-card density — `Granted by {primaryLabel} · {parentContext}`. Used by spell and proficiency fixed-grant cards. Shares source _semantics_ with ChoiceSet presentation, not identical copy (e.g. `Granted by Keen Senses · Elf trait` vs allowance `Keen Senses` / `Elf species trait`). That difference is intentional.                                           |
| `formatChoiceSetProvenanceParentContext`     | `runtime/character/sheet/format-selection-source-label.ts`             | Semantic source phrasing for ChoiceSet `sourceLabel` (`Fighter class`, `Elf species trait`, `Guard role`, `Origin`). Builder `sourceLine` is a gated density of this string.                                                                                                                                                                                           |
| `formatProficiencySourceLabel`               | `resolvers/proficiency/format-proficiency-source-label.ts`             | Thin wrapper over `formatSelectionSourceLabel` with proficiency `rowKind`.                                                                                                                                                                                                                                                                                             |
| `formatSavingThrowProficiencyLabel`          | `resolvers/proficiency/format-saving-throw-proficiency-label.ts`       | Saving throw row label (`DEX · Dexterity`).                                                                                                                                                                                                                                                                                                                            |
| `resolveProficiencyStepModel`                | `resolvers/proficiency/resolve-proficiency-step-model.ts`              | Proficiencies step view model: `fixedGrants` summary rows, interactive `sections`, `hasPendingChoices`, `hasUnresolvedPrerequisites`. Copy helpers live in `format-proficiency-step-copy.ts` and `resolve-proficiency-choice-presentation.ts`.                                                                                                                         |
| `resolveProficiencyChoicePresentation`       | `resolvers/proficiency/resolve-proficiency-choice-presentation.ts`     | Identity primitive: heading, ungated `sourceLabel`, Builder-gated `sourceLine`, and `headingSourceCoverage`. Producers use `.heading` for `ChoiceSet.label`.                                                                                                                                                                                                           |
| `resolveProficiencyChoiceSetPresentation`    | `resolvers/proficiency/resolve-proficiency-choice-presentation.ts`     | Preferred UI-model consumer API: identity plus `poolDescription`. Builder and Quick NPC both consume this so heading / source / pool are not recombined per surface.                                                                                                                                                                                                   |
| `resolveProficiencyPickerItems`              | `resolvers/proficiency/resolve-proficiency-picker-items.ts`            | Proficiency picker row state (granted overlap + selection full); optional `compactSummary` for `skillProficiency` rows.                                                                                                                                                                                                                                                |
| `validateProficiencyChoiceSets`              | `validate/validate-choice-sets.ts`                                     | Stale proficiency selections (`proficiency_no_longer_available`).                                                                                                                                                                                                                                                                                                      |
| `evaluateEquipmentPackageSwitch`             | `equipment/inventory/equipment-package-switch.ts`                      | Shared evaluator for package-switch preview, draft validation, and commit readiness (`noConflict` / `resolvable` / `blocked`).                                                                                                                                                                                                                                         |
| `buildEquipmentPackageSwitchPreview`         | `equipment/inventory/equipment-package-switch.ts`                      | Thin wrapper: evaluator with committed purchase quantities.                                                                                                                                                                                                                                                                                                            |
| `canSwitchEquipmentPackage`                  | `equipment/inventory/equipment-package-switch.ts`                      | Thin wrapper: `noConflict` or resolvable draft within target allowance.                                                                                                                                                                                                                                                                                                |
| `buildEquipmentPackageSwitchPatch`           | `equipment/inventory/equipment-package-switch.ts`                      | Re-evaluates with `committedInventorySnapshot`; atomic selection + purchase patch or structured `commitError`.                                                                                                                                                                                                                                                         |
| `buildStartingPackageConversionPreview`      | `equipment/inventory/starting-package-conversion.ts`                   | Preview package→gold conversion rows and eligibility before commit.                                                                                                                                                                                                                                                                                                    |
| `resolveEquipmentStepModel`                  | `equipment/step/resolve-equipment-step-model.ts`                       | Unified equipment-step read model (readiness + funding + budget).                                                                                                                                                                                                                                                                                                      |
| `applyEquipmentStepAction`                   | `equipment/step/apply-equipment-step-action.ts`                        | Canonical equipment-step draft mutations (Phase C complete).                                                                                                                                                                                                                                                                                                           |
| `clampEquipmentPurchaseQuantity`             | `equipment/inventory/resolve-equipment-purchase-quantity-limits.ts`    | Budget/cap clamp for purchase quantity edits.                                                                                                                                                                                                                                                                                                                          |

## Equipment step command API (Phase B)

Canonical runtime entry points for equipment-step orchestration. Dashboard should
dispatch `EquipmentStepAction` values through `applyEquipmentStepAction` instead of
re-implementing draft mutations in `equipment-step.lib.ts`.

### Types

| Type                              | Module                                           | Purpose                                                                                                       |
| --------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
| `EquipmentStepUnavailableReason`  | `equipment/equipment-step-unavailable.ts`        | Typed missing-context surface (`class_missing`, `choice_sets_loading`, …).                                    |
| `EquipmentStepAction`             | `equipment/equipment-step-action.ts`             | Discriminated union of step mutations — all domain mutations dispatch here.                                   |
| `EquipmentStepActionResult`       | `equipment/equipment-step-action.ts`             | Structured domain output: `applied` \| `needs_resolution` \| `blocked` \| `invalid` — no user-facing strings. |
| `EquipmentStepRemoveTarget`       | `equipment/equipment-step-action.ts`             | Inventory row removal target (`package` \| `purchase` \| `magicItemGrant`).                                   |
| `EquipmentStepModel`              | `equipment/step/resolve-equipment-step-model.ts` | Unified read model: `readiness`, funding snapshots, optional `budget`.                                        |
| `ResolveEquipmentStepModelResult` | `resolve-equipment-step-model.ts`                | `{ status: 'available', model }` or `{ status: 'unavailable', reason }`.                                      |

### Entry points

```typescript
resolveEquipmentStepModel({
  draft,
  catalogIndex,
  context,
  resolvedChoiceSets, // null → choice_sets_loading
  startingWealth?,
  includeBudget?,
}): ResolveEquipmentStepModelResult

applyEquipmentStepAction({
  draft,
  catalogIndex,
  action,
  budget?,
  acquisitionContext?,
}): EquipmentStepActionResult
```

Readiness is resolved inside `resolveEquipmentStepModel` — do not call
`resolveEquipmentStepReadiness` in parallel when the model is available.

### Phase C — equipment step actions

All domain mutations dispatch through `applyEquipmentStepAction`:

| Action kind                 | Replaces (deleted dashboard helpers)     |
| --------------------------- | ---------------------------------------- |
| `skip_starting_equipment`   | `buildEquipmentSkipPatch`                |
| `select_package`            | `buildEquipmentSelectionPatch`           |
| `add_purchase`              | `buildEquipmentAddPurchasePatch`         |
| `remove_entry`              | `buildEquipmentRemoveEntryPatch`         |
| `set_purchase_quantity`     | `buildEquipmentSetPurchaseQuantityPatch` |
| `remove_purchase_quantity`  | `buildMagicItemPurchaseRemovalPatch`     |
| `acquire_magic_item`        | `buildMagicItemAcquisitionPatch`         |
| `apply_purchase_intent`     | `buildEquipmentPurchaseIntentPatch`      |
| `release_magic_item_grant`  | `buildMagicItemGrantReleasePatch`        |
| `resolve_package_switch`    | `buildEquipmentPackageSwitchPatch`       |
| `commit_package_conversion` | `buildStartingPackageConversionPatch`    |

Dashboard hooks (`use-equipment-step`, `use-equipment-picker-acquisition`) apply
patches from `{ status: 'applied' }` results only. Conflicting `select_package`
returns `{ status: 'needs_resolution', resolution }` to open the package-switch
modal; commits dispatch `resolve_package_switch` or `commit_package_conversion`.

### Package-switch presentation boundary

`equipment-package-switch-resolution.lib.ts` (dashboard) **only adapts** contracts
evaluator output:

- Copy: titles, descriptions, blocking-reason messages, stale-inventory notice
- View models: row grouping, budget status labels, staged-removal chrome

Domain rules live in `evaluateEquipmentPackageSwitch` and
`buildEquipmentPackageSwitchPatch` — the dashboard module does not re-evaluate switch
eligibility independently.

## Directory layout

```text
character-builder/
  context.ts, steps.ts, choice-set.ts, …   engine entry points (root)
  draft/                                   draft shape, scope, storage, prune helpers
  equipment/                               step ops, purchase channel, package switch
  finalize/                                finalize orchestration + zod issue messages
  ability/                                 ability generation + score recommendations
  progression/                             builder level + hit points
  preview/                                 builder preview assembly + available content
  readiness/
    step-readiness.ts              derived empty/default state for advanced steps (BENCH-120)
    step-readiness-helpers.ts      choice-set filtering + message formatting for readiness
    resolve-review-blocking-summary.ts
    resolve-unresolved-choice-set-summaries.ts
  messages/
    character-builder-messages.ts  validation + step readiness message catalogs
    character-builder-chrome-messages.ts
    character-builder-preview-messages.ts
    character-builder-level-messages.ts
    character-builder-dependent-choice-messages.ts
  assembly/                      finalize orchestration (assemble-*.ts)
  validate/                      draft/step validation by phase
  resolvers/
    registry/     choice-sources, resolve-choices, choice-source-resolver
    grants/       grant-choice-sets, unlocked-grant-choice-sets
    ruleset/      language ChoiceSets
    species/      heritage + trait grant ChoiceSets
    class/        skill + feature grant ChoiceSets
    equipment/    starting equipment + pool choice options + step readiness
    spellcasting/ spellcasting profile + cantrip/spell ChoiceSets + step readiness
    proficiency/  proficiencies step view model + picker items + step readiness (BENCH-115)
```

## Builder step readiness (BENCH-120)

Derived **empty/default** state for the Equipment, Spells, and Proficiencies steps.
Readiness guides step-body copy and dashboard rail affordances; it does **not**
replace `validateCharacterBuild` or `isBuilderStepComplete`.

### Types

| Type                        | Values / fields                                                                                                |
| --------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `BuilderStepReadiness`      | `blocked` · `notApplicable` · `readyEmpty` · `readyWithChoices` · `complete`                                   |
| `BuilderStepReadinessState` | `readiness`, optional `message` / `helperText`, optional `classDependentBlocked` (proficiencies partial block) |

### Entry point

```typescript
resolveBuilderStepReadiness(
  stepId: 'feats' | 'proficiencies' | 'equipment' | 'spells',
  draft,
  context,
  resolvedChoiceSets,
): BuilderStepReadinessState
```

Delegates to `resolveEquipmentStepReadiness`, `resolveSpellsStepReadiness`
(uses `resolveSpellStepApplicability` first), and `resolveProficienciesStepReadiness`.

### Semantics (summary)

| Readiness          | Meaning                                                                                    |
| ------------------ | ------------------------------------------------------------------------------------------ |
| `blocked`          | Upstream choice missing (no class). Proficiencies: partial — origin languages still apply. |
| `notApplicable`    | Dependencies met; step does not apply (non-caster, inactive spellcasting).                 |
| `readyEmpty`       | Applicable; nothing to pick (e.g. class with no starting equipment ChoiceSets).            |
| `readyWithChoices` | Unresolved editable choices — render full step UI.                                         |
| `complete`         | Required choices satisfied, or skip/empty complete path.                                   |

User-facing copy lives in `characterBuilderStepReadinessMessages`
(`messages/character-builder-messages.ts`) under `validation.characterBuilder.readiness.*`.
Section-level proficiency choice empty copy uses
`characterBuilderProficiencyChoiceEmptyMessages` (base and `*Additional` variants) via
`formatProficiencyChoiceEmptyMessage(choiceType, { additional? })` and
`formatProficiencySectionEmptyMessage`. Builder choice drawer headings use
`formatChoiceSetDrawerHeading(choiceType)`. Shared catalog picker chrome
(search, sort, choose, add, empty states) uses `formatCatalogPickerCopy`.

### Dashboard rail mapping

Implemented in `apps/dashboard/.../lib/builder/builder-step-visual-status.ts` when
`resolvedChoiceSets !== null`:

| Readiness          | Rail `StepStatus`                               | Aria label note  |
| ------------------ | ----------------------------------------------- | ---------------- |
| `blocked`          | `notStarted` (or `current` when step is active) | —                |
| `notApplicable`    | `locked`                                        | "not applicable" |
| `readyEmpty`       | `complete`                                      | —                |
| `readyWithChoices` | existing completion / current logic             | —                |
| `complete`         | `complete`                                      | —                |

Step bodies render `BuilderStepReadinessPanel` from readiness `message` /
`helperText`:

- Full-block (`blocked` without `classDependentBlocked`): muted empty-state copy
- Partial-block proficiencies (`classDependentBlocked`): info inline notice;
  origin-language choices remain visible; class-dependent sections stay hidden

## Picker compact summaries

Collapsed catalog picker headers use **resolver-owned compact summaries** in
`@rpg/contracts`. Dashboard maps those objects to structured `CatalogMetadataLine`
segments via domain mappers under `apps/dashboard/.../<domain>/picker/` and renders
with content `CatalogMetadataRenderer` (presentation only — badge tone, segment
layout). Do not rebuild summaries from raw catalog entities in UI.

| Domain    | Builder                               | Resolver field    | Contracts module                                                                               |
| --------- | ------------------------------------- | ----------------- | ---------------------------------------------------------------------------------------------- |
| Equipment | `buildEquipmentCompactSummary`        | (view model)      | `content/equipment/equipment-compact-display.ts` — `comparisonGroups`                          |
| Spells    | `resolveSpellPickerMetadata`          | `compactSummary`  | `resolvers/spellcasting/resolve-spell-picker-metadata.ts`                                      |
| Skills    | `buildSkillProficiencyCompactSummary` | `compactSummary?` | `content/skill-proficiency/skill-proficiency-compact-display.ts` (skill proficiency rows only) |

Picker metadata is intentionally curated for decision value. It has a fixed
semantic budget and must not become an exhaustive dump of entity attributes.

Spell compact rows keep at most four groups (`MAX_SPELL_PICKER_METADATA_GROUPS`).
Classification and casting time are required. Optional facts compete by inclusion
priority (concentration, ritual, non-default range, timed duration, self range),
then render in display order. Concentration duration is compact (`Concentration 10 min`);
instantaneous duration is omitted. `buildSpellPickerCompactSummary` stores that
result as `compactSummary.groups`. The same groups feed Quick NPC previews and
global-search secondary text.

Spell detail stats and character-sheet spell headers do not use this budget.
Detail duration stays on `formatSpellDurationLabel`.

## Internal choice-source registry (`CHOICE_SOURCE_RESOLVERS`)

Ordered modules in `resolvers/registry/choice-sources.ts`. Each entry has signature
`(draft, context, catalogIndex) => ChoiceSet[]`. `resolveAvailableChoices`
concatenates results.

Registry entries are **thin adapters** (`resolve-*-choices.ts`) that delegate to
**implementation modules** (`resolve-*-choice-sets.ts`). See
`ruleset/resolve-ruleset-language-choices.ts` → `ruleset/resolve-language-choice-sets.ts`.

| Entry (adapter)                   | Folder          | Implementation module                        | Status                      | Emits                                                                                                                              |
| --------------------------------- | --------------- | -------------------------------------------- | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `resolveRulesetLanguageChoices`   | `ruleset/`      | `resolve-language-choice-sets.ts`            | **Implemented**             | Ruleset origin language picks (`language`).                                                                                        |
| `resolveSpeciesHeritageChoices`   | `species/`      | `resolve-species-heritage-choice-sets.ts`    | **Implemented**             | Heritage `trait` ChoiceSet when species has `heritage`.                                                                            |
| `resolveSpeciesTraitGrantChoices` | `species/`      | `resolve-species-trait-grant-choice-sets.ts` | **Implemented**             | L1 trait grants via `resolveGrantGroupsFromContent` + `getUnlockedGrantsAtLevel`; includes selected heritage option grants.        |
| `resolveClassSkillChoices`        | `class/`        | `resolve-class-skill-choice-sets.ts`         | **Implemented**             | Class `proficiencies.skills` pick (`skillProficiency`).                                                                            |
| `resolveClassToolChoices`         | `class/`        | `resolve-class-tool-choice-sets.ts`          | **Implemented** (BENCH-116) | Class `characterCreation.proficiencies.tools` pick (`toolProficiency`) via `ToolProficiencyPool` + `resolveToolPoolChoiceOptions`. |
| `resolveClassFeatureGrantChoices` | `class/`        | `resolve-class-feature-grant-choice-sets.ts` | **Implemented**             | L1 class feature grants (feat/proficiency/equipment/language choices).                                                             |
| `resolveStartingEquipmentChoices` | `equipment/`    | `resolve-starting-equipment-choice-sets.ts`  | **Implemented** (BENCH-088) | Starting-equipment package picks.                                                                                                  |
| `resolveSpellcastingChoices`      | `spellcasting/` | `resolve-spellcasting-choice-sets.ts`        | **Implemented** (BENCH-089) | Cantrip and prepared-spell ChoiceSets.                                                                                             |

### Grant traversal contract

All trait and feature grant walkers **must** use:

```typescript
const groups = resolveGrantGroupsFromContent(content, parentUnlock)
const grants = getUnlockedGrantsAtLevel(groups, level, parentLevel)
```

Class and subclass feature occurrences call `resolveClassFeatureGrantGroups` during expansion so `kind: 'asi'` rows emit feat grants without stored `grantGroups`. Resolvers never read a parallel `grants` bag; they walk `grantGroups` through the helpers above (or the class-feature grant projection during cohort collection).

### Level-1 seed choice shapes (BENCH-086 inventory)

| Shape key                   | Resolver                                                                                         |
| --------------------------- | ------------------------------------------------------------------------------------------------ |
| `heritage`                  | `resolveSpeciesHeritageChoices`                                                                  |
| `classSkills:choose:from`   | `resolveClassSkillChoices`                                                                       |
| `classTools:choose:pool`    | `resolveClassToolChoices` (legacy `from[]` normalized to explicit pool on parse)                 |
| `featChoice:origin`         | `resolveSpeciesTraitGrantChoices` (`feat` → **Feats** step; `required` from completeness policy) |
| `featChoice:fighting-style` | `resolveClassFeatureGrantChoices` (`feat` → **Feats** step; `required` from completeness policy) |
| `starting-equipment`        | `resolveStartingEquipmentChoices`                                                                |
| `equipment:filtered:tool`   | `resolveStartingEquipmentChoices` (nested package pick)                                          |
| `grant:proficiency_choice`  | No nested ChoiceSet — `resolveProficiencyLinkedEquipmentGrant` at assembly time                  |
| `damageType:heritage`       | Not a top-level ChoiceSet — applied when heritage option is selected                             |

## Builder orchestration (`character-builder/assembly/`)

`resolveCharacterBuild` derives ChoiceSets via `resolveAvailableChoices`, then
`resolveCharacterBuildLoadout` runs these assembly modules so preview, advisories,
and finalize share the same loadout facts. `buildCharacterPreviewFromResolution`
(`preview/preview.ts`) maps a ready loadout into the right-panel preview model.
Each assembler composes creature primitives, draft selections, and character
assembly with `CharacterSelectionSource` provenance.

| Module                                                | Domain                                                                                                                                                                                 | Called from                                            |
| ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `assembly/assemble-language-proficiencies.ts`         | Languages (ruleset grants, origin ChoiceSet picks, class-feature fixed `languages` grants)                                                                                             | `assemble-proficiencies.ts`, finalize                  |
| `assembly/assemble-skill-proficiencies.ts`            | Skills (class-fixed, grant-derived, ChoiceSet picks)                                                                                                                                   | `assemble-proficiencies.ts`                            |
| `assembly/assemble-tool-proficiencies.ts`             | Tools (class-fixed, grant-derived, ChoiceSet picks)                                                                                                                                    | `assemble-proficiencies.ts`                            |
| `assembly/assemble-weapon-proficiencies.ts`           | Weapons (class-fixed, grant-derived, ChoiceSet picks)                                                                                                                                  | `assemble-proficiencies.ts`                            |
| `assembly/assemble-armor-proficiencies.ts`            | Armor (class-fixed, grant-derived, ChoiceSet picks)                                                                                                                                    | `assemble-proficiencies.ts`                            |
| `assembly/assemble-grant-proficiencies.ts`            | Fixed grant rows from species traits, heritage, and class features                                                                                                                     | domain `assemble-*-proficiencies.ts`                   |
| `resolvers/grants/collect-active-character-grants.ts` | Active unlocked grant cohort with provenance                                                                                                                                           | `assemble-grant-proficiencies.ts` and builder reducers |
| `assembly/selection-source-from-choice-set.ts`        | ChoiceSet source metadata → `CharacterSelectionSource`                                                                                                                                 | domain `assemble-*-proficiencies.ts`                   |
| `mergeSkillProficiencyEntries`                        | Skills (dedupe)                                                                                                                                                                        | `assemble-skill-proficiencies.ts`                      |
| `mergeToolProficiencyEntries`                         | Tools (dedupe)                                                                                                                                                                         | `assemble-tool-proficiencies.ts`                       |
| `mergeWeaponProficiencyEntries`                       | Weapons (dedupe)                                                                                                                                                                       | `assemble-weapon-proficiencies.ts`                     |
| `mergeArmorProficiencyEntries`                        | Armor (dedupe)                                                                                                                                                                         | `assemble-armor-proficiencies.ts`                      |
| `assembly/assemble-starting-equipment.ts`             | Equipment + wealth (`target.proficiency_choice` grants resolve from proficiency answers; see [equipment-proficiency-patterns.md](character-builder-equipment-proficiency-patterns.md)) | `assembly/resolve-character-build-loadout.ts`          |
| `assembly/assemble-spellcasting.ts`                   | Spells                                                                                                                                                                                 | `finalize/finalize.ts`                                 |
| `assembly/assemble-proficiencies.ts`                  | Aggregate                                                                                                                                                                              | `assembly/resolve-character-build-loadout.ts`          |

`assemble-language-proficiencies.ts` merges three language sources at finalize:

1. Ruleset automatic grants (e.g. Common via `proficiencyGrants.languages`)
2. Draft selections from language ChoiceSets (e.g. origin languages)
3. Fixed `languages` grants from unlocked class features (e.g. Druidic on the Druid class)

Species trait / heritage fixed language grants remain follow-on work. Grant-derived
skill/weapon/tool/armor proficiencies finalize via `assemble-grant-proficiencies.ts`
and domain `assemble-*-proficiencies.ts` modules (BENCH-117).

## Creature primitives (`runtime/creature/`)

Promoted catalog/grant expansion reused across builder, NPC, and future monster surfaces.
Import via `runtime/creature/` modules or the `creature/index.ts` barrel.

| Module                               | Exports (examples)                                                                                                          | Consumed by                                     |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| `grants/languages.ts`                | `resolveLanguagesFromChoiceSource`, `resolveLanguageIdsFromGrantSet`                                                        | Language ChoiceSets, finalize, grant ChoiceSets |
| `proficiency/proficiencies.ts`       | `listSkillsMatchingPool`, `listWeaponsMatchingPool`, `listToolsMatchingPool`, `listArmorMatchingPool`, `*PoolChoiceOptions` | Grant proficiency ChoiceSets, finalize          |
| `equipment/equipment.ts`             | `listEquipmentMatchingPool`, `toEquipmentContentId`                                                                         | Equipment pool options, starting equipment      |
| `class-spellcasting/spellcasting.ts` | `cantripsKnownAtLevel`, `maxSelectableSpellLevel`                                                                           | `builder-spellcasting.ts`                       |

### Promotion backlog

| Candidate         | Disposition                                                                                         |
| ----------------- | --------------------------------------------------------------------------------------------------- |
| `validate/` split | Done — `types`, `issue`, `validate-step-fields`, `validate-choice-sets`, `validate-character-build` |

## Deferred / folded resolvers

| Resolver                                  | Disposition                                                                                                                                        |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `resolveSpellPickerItems`                 | `resolvers/spellcasting/resolve-spell-picker-items.ts`                                                                                             | **Implemented** (BENCH-105) — spell picker row state + `compactSummary` (built once in resolver)                                                                                              |
| `resolveProficiencyStepModel`             | `resolvers/proficiency/resolve-proficiency-step-model.ts`                                                                                          | **Implemented** — proficiencies step view model (`fixedGrants`, interactive `sections`, prerequisite flags)                                                                                   |
| `resolveProficiencyPickerItems`           | `resolvers/proficiency/resolve-proficiency-picker-items.ts`                                                                                        | **Implemented** (BENCH-115) — proficiency picker row state; skill rows include `compactSummary`                                                                                               |
| `deriveEquipmentRecommendations`          | `equipment/picker/derive-equipment-recommendations.ts`                                                                                             | **Implemented** — tiered recommendations; supersedes BENCH-095 boolean recommendation                                                                                                         |
| `isToolProficient`                        | `runtime/creature/proficiency/proficiencies.ts`                                                                                                    | Creature-level tool proficiency predicate (`toolId` slug/id or `toolCategory` match)                                                                                                          |
| `deriveRecommendedLanguageIds`            | `resolvers/proficiency/derive-recommended-language-ids.ts`                                                                                         | **Implemented** — species `languageAffinities ∩` ChoiceSet options; never expands pool                                                                                                        |
| `resolveEquipmentPickerItems`             | `equipment/picker/resolve-equipment-picker-items.ts`                                                                                               | **Implemented** (BENCH-095) — picker row state (`purchaseAvailability` / `isWithinRemainingBudget`) + search text; browse order in [content-ranking.md](character-builder/content-ranking.md) |
| `resolveStartingEquipmentOptionSummaries` | `equipment/starting/resolve-starting-equipment-option-summaries.ts`                                                                                | **Implemented** (BENCH-095) — starting package card summaries                                                                                                                                 |
| `resolveAvailableFeats`                   | Deferred — feat ChoiceSets flow through grant cohort adapters (`active-grant-choice-sets.ts`) using `CharacterBuildCatalog.feats` and `featsById`. |
| Campaign allow/deny filtering             | **`resolvePlayableBuilderContent`** — playable(playActor) over campaign catalog                                                                    |

### Proficiencies step model

`resolveProficiencyStepModel` separates **fixed grants** from **interactive choice sections**:

- `fixedGrants`: compact summary rows for **Saving Throws**, **Weapons**, and **Armor** only (`sourceGroups[]` grouped by compact source label).
- Fixed grants for **skills**, **tools**, and **languages** render as grant cards inside their interactive section bodies (`section.grantedRows` with grant-card provenance).
- `sections`: categories with one or more ChoiceSets — merged `selectedRows`, per-set `choiceBlocks`, topology-driven `subhead` / `emptyMessage`, optional aggregate `{n} / {N} chosen`.
- `hasUnresolvedPrerequisites`: true when class progression applies but no class is chosen (prevents treating origin-language satisfaction as step completion).
- Fixed vs choice-derived preview rows share `isFixedProficiencyGrant` / `isChoiceDerivedProficiencyGrant` in `proficiency-grant-classification.ts`.

Dashboard merges readiness via `reconcileProficiencyStepReadiness` and filters visible content with `resolveVisibleProficiencyStepContent`.

## Selection-source provenance

Fixed grants and inventory rows carry `CharacterSelectionSource[]` provenance. Choice blocks carry
parallel facts in `ChoiceSet.provenance`. Both surfaces share one resolver and three presentation
densities in `format-selection-source-label.ts`:

| Density        | Example                                     | Use today                                                                                                   |
| -------------- | ------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| **compact**    | `Ranger`                                    | Proficiency granted-summary source column                                                                   |
| **standard**   | `Ranger · Favored Enemy`                    | Reserved for equipment/picker migration                                                                     |
| **grant-card** | `Granted by Favored Enemy · Ranger feature` | Spell fixed grants and proficiency skill, tool, and language section cards (`ChoiceGrantedRow.sourceLabel`) |

Flow: `CharacterSelectionSource` + catalog → `resolveSelectionSourceProvenance` → density formatter.
Compact and legacy single-source labels delegate to the resolver; compact keeps class names for class
grants, maps `characterCreation` to `Origin` (not the origin-language choice label), and uses coarse
`Species` / `Heritage` tokens when catalog enrichment is unavailable. Legacy class grants stay
`Granted by {class}`.
Grant-card lines answer “why do I have this?” only — no casting frequency or slot language.
Choice-block `sourceLabel` / gated `sourceLine` copy delegates parent-context phrasing to
`formatChoiceSetProvenanceParentContext` so hierarchy rules stay in one module.
UI surfaces should call `resolveProficiencyChoiceSetPresentation` rather than combining the
identity primitive with pool-description helpers. Fixed-grant rows keep grant-card density;
do not rewrite grant-card copy to match ChoiceSet allowance copy.

## Recommendation sources

Shared recommendation vocabulary lives in
`runtime/character-builder/recommendation/`. A requirement is never a recommendation
strength. Soft signals, requirement definitions, option state, and active-choice
relevance are separate facts. Domain policies compose the shared comparator primitives.

`RecommendationSourceRef` uses `kind: 'role'` at this boundary. Adapters map
`NpcRecommendationSource` and organization class sources from `template` onto `role`,
and map Quick NPC display sources (`title`, `organization`, `role`). `campaign` has
no recommendation-source mapping.

`formatRecommendationSourceLabel` canonical density reads "Fighter class", "Guard role",
"Captain title", and "Elf species". Quick NPC choice hints and attribute helpers call
the same formatter at `choice-hint` and `attribute-helper` density so existing
"Suggested by …" sentences stay unchanged. Both dashboard composers
(`startingChoiceItemSuggestionHint` and `formatSuggestionHelper`) build those sentences
with `formatSuggestedBySentence` / `formatSourceSuggestsSentence`.

Equipment evidence carries an optional `source`. Proficiency compatibility evidence
has none. Picker rows keep that evidence on `state.evidence` and the split facts on
`state.resolved`.

`resolveEquipmentPresentationFacts` turns those facts into semantic copy. Copy is
**kind-based**: "Required by class", "Recommended by species", "Matches focus
requirement" (an open `anyOf` focus requirement), and "Satisfies focus requirement" (the
item that satisfies it). The named source (`Wizard class`) goes in `sourceLabels`, which
the dashboard renders as supplemental `title` text. Other copy:

- "Proficient", with "Granted by Rogue class".
- "Not proficient", with the long advisory sentence as `detail`.
- "Requires STR 15", with "Requires STR 15; character has STR 12." as `detail`.
- Source state: "In your package"; "Starting option" or "Proficiency available" for an open
  pool; "Included in package option" for an alternative package.

Each fact carries a presentation discriminator from `OPTION_PRESENTATION_DISCRIMINATORS`:

- Requirements: `required`, `requirement-match`.
- Recommendation and compatibility: `recommended`, `proficient`, `not-proficient`,
  `ability-requirement-unmet`.
- Source and focus: `in-package`, `open-pool`, `alternative-package`, `spellcasting-focus`.

The discriminator is a one-way label for adapters, which branch on it and never on labels.
It does not replace `OptionRequirement`, `OptionRecommendation`, `OptionState.selection`,
or compatibility. Ranking reads `OptionRequirement.role`, never facts.

Facts also carry data that surfaces may filter on. Contracts never suppress a fact for
this:

- `sourceKind`: the requirement owner or recommendation signal kind.
- `requirementRole`: `candidate` or `satisfier`. An alternate whose requirement another
  item already satisfies emits no fact.
- `owned`: on recommendation facts, from `OptionState.owned`.
- `ability`: on `ability-requirement-unmet` facts.

Visibility per surface is the dashboard's context policy (see
[character-builder-picker-chrome.md](../../../apps/dashboard/docs/character-builder-picker-chrome.md#selection-row-status-guidance-and-context-policy)).
The old `ownedQuantity` / `included` path is gone.

`projectEquipmentSelection` merges live quantity and supply onto `OptionState.selection`
without changing recommendation strength or requirement roles. Supply sources use
`EquipmentSupplySource`. Legacy persisted `npcTemplate` records adapt to `role` or
`role-default` at that boundary. Recommendation sources stay on
`OptionRecommendation`. `resolveEquipmentAdditionPolicy` is the single vs quantity
decision (`grant`, `inventory`, blocked `acquisition`, or an idempotent classed-weapon
`requirement`). Row UI calls that policy instead of `isEquipmentStackable`.

The dashboard owns badge tone, two-source inline truncation, and tooltips. Builder
picker rows map facts through the selection-row pipeline. Quick NPC combobox rows read
`resolveEquipmentOptionRowPresentation`, then keep their own chrome. Supply phrases
use selection-source formatting (`Guard role`, `Fighter starting equipment`). They
are not recommendation copy.
Language and spell rows use the same soft-recommendation fact (`OptionRecommendation`)
instead of a hardcoded "Recommended" string. `suggestedBy` stores
`RecommendationSourceRef` values, including every package-bias source and class spell
recommendations. Role equipment preferences are strong signals with `source: { kind: 'role' }`
on `deriveEquipmentRecommendations`; the `NpcTemplate*` rename stays deferred.

## Starting-equipment contribution identity

Each class starting-equipment entry is one independently quantifiable contribution:

- An equipment grant resolves to one equipment id and its authored quantity. `equipped` and modifiers stay on that same inventory row.
- A proficiency-linked grant resolves to one equipment id from the linked tool-proficiency answer, with the authored quantity.
- A choice entry is constrained to `choose: 1` and materializes one selected equipment id at quantity 1. Additional picks are separate entries, each with its own id.
- Assembly appends that one row. Pack contents, modifiers, and equipped state do not split an entry into several contributions.

Override identity is therefore the authored entry `id`, unique within its package option. Identity for a contribution is `(classId, packageId, entryId)`. The shared equipment-grant choice schema still allows `choose >= 1` for other content.

## Class package choice

`draft.equipment.classPackage` is the Quick NPC package decision. The builder still fills the top-level starting-equipment ChoiceSet; Quick NPC seeds this union before that fill.

| State                              | Meaning                                                                         |
| ---------------------------------- | ------------------------------------------------------------------------------- |
| `unresolved`                       | No caller decision. Automatic fill may choose a package.                        |
| `unavailable`                      | This class has no package to choose here.                                       |
| `declined`                         | The class package contributes nothing. Grants, magic items, and purchases stay. |
| `selected` + `intent: 'automatic'` | Recommendation. Empty `entryQuantities`. The fill may replace the package.      |
| `selected` + `intent: 'explicit'`  | Caller pinned the package. `entryQuantities` may reduce authored quantities.    |

A missing override key means the authored quantity. `0` drops the contribution. A value above the authored quantity clamps. Writing the authored quantity deletes the key. `isClassPackageCustomized` is true only for an explicit selection with at least one override.

Nested pool ChoiceSets are still `starting-equipment:{optionId}:{itemIndex}`. A choice entry whose effective quantity is `0` does not emit a nested set. Declined and unavailable omit the starting-equipment ChoiceSets entirely.

## Related helpers

| Helper                                | Location                                                         | Purpose                                                                                                                                                                                                            |
| ------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `collectActiveCharacterGrants`        | `resolvers/grants/collect-active-character-grants.ts`            | **Active cohort SSOT** — eligible occurrences for the current draft (replaces ad hoc `grantGroups` walks).                                                                                                         |
| `resolveChoiceSetsFromActiveCohort`   | `resolvers/grants/active-grant-choice-sets.ts`                   | Projects cohort occurrences to `ChoiceSet[]` with builder slot ids and provenance.                                                                                                                                 |
| `resolveActiveGrantChoiceSets`        | `resolvers/grants/active-grant-choice-sets.ts`                   | `collectActiveCharacterGrants` + `resolveChoiceSetsFromActiveCohort` entry point for registry adapters.                                                                                                            |
| `expandGrantOccurrences`              | `runtime/creature/grants/occurrences.ts`                         | Creature-layer occurrence expansion; consumed by cohort collection and catalog diagnostics.                                                                                                                        |
| `contentGrantToChoiceSets`            | `resolvers/grants/grant-choice-sets.ts`                          | Maps atomic `ContentGrant` choice shapes to `ChoiceSet`.                                                                                                                                                           |
| `unlockedGrantChoiceSets`             | `resolvers/grants/unlocked-grant-choice-sets.ts`                 | **Legacy / test-only** — single-row `grantGroups` walk; do not use for production builder paths (see [runtime-resolution-boundaries.md](runtime-resolution-boundaries.md#grant-infrastructure-character-builder)). |
| `resolveEquipmentPoolChoiceOptions`   | `equipment/starting/equipment-pool-choice-options.ts`            | Maps creature pool rows to `ChoiceSetOption[]`.                                                                                                                                                                    |
| `indexCharacterBuildCatalog`          | `context.ts`                                                     | Builds by-id lookup maps for resolver consumption.                                                                                                                                                                 |
| `indexPlayableBuilderCatalog`         | `preview/index-playable-builder-catalog.ts`                      | Indexes `resolvePlayableBuilderContent` for validation only.                                                                                                                                                       |
| `buildEquipmentCompactSummary`        | `content/equipment/equipment-compact-display.ts`                 | Equipment `comparisonGroups` + `kindLabel`. `standard` is the builder layout. `compact-row` emits one kind-specific fact and never uses weight.                                                                    |
| `projectEquipmentSelection`           | `equipment/inventory/project-equipment-selection.ts`             | Live quantity, add-more, and supply sources on a resolved option.                                                                                                                                                  |
| `resolveEquipmentAdditionPolicy`      | `equipment/inventory/resolve-equipment-addition-policy.ts`       | `single` or `quantity` for grant, inventory, acquisition, and requirement context.                                                                                                                                 |
| `resolveSpellPickerMetadata`          | `resolvers/spellcasting/resolve-spell-picker-metadata.ts`        | Curated spell picker groups. At most four. `buildSpellPickerCompactSummary` stores them on `compactSummary.groups`.                                                                                                |
| `buildSkillProficiencyCompactSummary` | `content/skill-proficiency/skill-proficiency-compact-display.ts` | Skill proficiency ability label + catalog `exampleUses`.                                                                                                                                                           |
