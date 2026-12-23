import { describe, expect, it } from 'vitest'
import {
  createEmptyCharacterBuilderDraft,
  indexCharacterBuildCatalog,
  resolveCharacterCreationPatch,
  resolveCharacterBuild,
} from '@rpg/contracts'
import type { CharacterBuildCatalog, CharacterBuildContext } from '@rpg/contracts'
import {
  collectActiveCharacterGrants,
  type ActiveGrantOccurrence,
} from '../../../contracts/src/rpg/runtime/character-builder/resolvers/grants/collect-active-character-grants'
import {
  isEffectiveBuilderStep,
  resolveEffectiveBuilderSteps,
  resolveSurvivingBuilderStepId,
} from '../../../contracts/src/rpg/runtime/character-builder/steps'
import { isFeatsBuilderStepApplicable } from '../../../contracts/src/rpg/runtime/character-builder/resolvers/feats/resolve-feats-step-applicability'
import { resolveSpellStepApplicability } from '../../../contracts/src/rpg/runtime/character-builder/resolvers/spellcasting/resolve-spell-step-applicability'
import { validateCharacterBuild } from '../../../contracts/src/rpg/runtime/character-builder/validate/validate-character-build'
import {
  builderTestRules,
  createCharacterBuildContext,
  startingWealthSeed,
} from '../../../contracts/src/rpg/runtime/character-builder/__tests__/fixtures/test-fixtures'

import { loadSeedClasses } from '../classes'
import { loadSeedFeats } from '../feats'
import { loadSeedSpecies } from '../species'

const RULESET = 'srd-cc-5.2.1'

function seedCatalog(): CharacterBuildCatalog {
  return {
    species: loadSeedSpecies(RULESET),
    classes: loadSeedClasses(RULESET),
    subclasses: [],
    spells: [],
    equipment: [],
    skillProficiencies: [],
    organizations: [],
    feats: loadSeedFeats(RULESET),
    languages: [],
  }
}

function seedContext(levelZeroRetainSpeciesTraits?: boolean): CharacterBuildContext {
  const catalog = seedCatalog()
  const levelZeroPatch =
    levelZeroRetainSpeciesTraits === undefined
      ? {}
      : {
          levelZeroNpcs: {
            enabled: true,
            retainSpeciesTraits: levelZeroRetainSpeciesTraits,
          },
        }

  return createCharacterBuildContext({
    catalog,
    characterCreationRules: {
      ...builderTestRules,
      ...resolveCharacterCreationPatch(levelZeroPatch, startingWealthSeed),
    },
  })
}

function fightingStyleExclusiveOccurrence(
  cohort: readonly ActiveGrantOccurrence[],
): ActiveGrantOccurrence {
  const occurrence = cohort.find(
    (row) =>
      row.grant.kind === 'exclusiveGrantChoice' &&
      row.grant.id === 'fighting-style-exclusive' &&
      row.sources[0]?.grantId === 'fighting-style',
  )
  expect(occurrence).toBeDefined()
  return occurrence!
}

describe('feats step flow (seed catalog)', () => {
  it('hides feats for a non-human wizard without feat grants', () => {
    const context = seedContext()
    const catalog = context.catalog
    const elf = catalog.species.find((row) => row.slug === 'elf')
    const wizard = catalog.classes.find((row) => row.slug === 'wizard')
    expect(elf).toBeDefined()
    expect(wizard).toBeDefined()

    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      species: { speciesId: elf!.id },
      class: { classId: wizard!.id, level: 1 },
    }

    expect(isFeatsBuilderStepApplicable(context, draft)).toBe(false)
    expect(isEffectiveBuilderStep(context, draft, 'feats')).toBe(false)
    const effectiveSteps = resolveEffectiveBuilderSteps(context, draft)
    const abilityIndex = effectiveSteps.findIndex((step) => step.id === 'abilities')
    expect(effectiveSteps[abilityIndex + 1]?.id).toBe('proficiencies')
  })

  it('shows feats for human versatile before a class is chosen', () => {
    const context = seedContext()
    const human = context.catalog.species.find((row) => row.slug === 'human')
    expect(human).toBeDefined()

    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      species: { speciesId: human!.id },
      class: { level: 1 },
    }

    expect(isFeatsBuilderStepApplicable(context, draft)).toBe(true)
    expect(isEffectiveBuilderStep(context, draft, 'feats')).toBe(true)
  })

  it('shows feats and origin at level 0 when retainSpeciesTraits is true', () => {
    const context = seedContext(true)
    const human = context.catalog.species.find((row) => row.slug === 'human')!

    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      species: { speciesId: human.id },
      class: { level: 0 },
    }

    expect(isFeatsBuilderStepApplicable(context, draft)).toBe(true)
    expect(isEffectiveBuilderStep(context, draft, 'feats')).toBe(true)
    const resolution = resolveCharacterBuild(draft, context)
    expect(resolution.choices.status).toBe('ready')
    if (resolution.choices.status !== 'ready') return
    expect(
      resolution.choices.choiceSets.some(
        (set) => set.choiceType === 'feat' && set.label?.toLowerCase().includes('origin'),
      ),
    ).toBe(true)
  })

  it('omits human origin feats for level 0 builds that drop species traits', () => {
    const context = seedContext(false)
    const human = context.catalog.species.find((row) => row.slug === 'human')!

    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      species: { speciesId: human.id },
      class: { level: 0 },
    }

    expect(isFeatsBuilderStepApplicable(context, draft)).toBe(false)
    expect(isEffectiveBuilderStep(context, draft, 'feats')).toBe(false)
  })

  it('moves to the next surviving step when feats is removed from the flow', () => {
    const context = seedContext()
    const wizard = context.catalog.classes.find((row) => row.slug === 'wizard')!
    const elf = context.catalog.species.find((row) => row.slug === 'elf')!

    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      species: { speciesId: elf.id },
      class: { classId: wizard.id, level: 1 },
      currentStepId: 'feats' as const,
    }
    const effectiveSteps = resolveEffectiveBuilderSteps(context, draft)
    expect(effectiveSteps.some((step) => step.id === 'feats')).toBe(false)

    const surviving = resolveSurvivingBuilderStepId('feats', effectiveSteps)
    expect(surviving).toBe('proficiencies')
  })

  it.each([
    { classSlug: 'paladin', branchOptionId: 'blessed-warrior' },
    { classSlug: 'ranger', branchOptionId: 'druidic-warrior' },
  ] as const)(
    'keeps feats visible after selecting the $branchOptionId exclusive branch on $classSlug',
    ({ classSlug, branchOptionId }) => {
      const context = seedContext()
      const characterClass = context.catalog.classes.find((row) => row.slug === classSlug)!
      const draft = {
        ...createEmptyCharacterBuilderDraft(),
        class: { classId: characterClass.id, level: 2 },
        abilities: { scores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 } },
      }
      const catalogIndex = indexCharacterBuildCatalog(context.catalog)
      const cohort = collectActiveCharacterGrants({
        draft,
        catalogIndex,
        characterClass,
        buildContext: context,
      })
      const occurrence = fightingStyleExclusiveOccurrence(cohort)
      const draftWithBranch = {
        ...draft,
        featConfigurations: {
          [occurrence.key]: {
            kind: 'exclusiveBranch' as const,
            optionId: branchOptionId,
          },
        },
      }

      expect(isFeatsBuilderStepApplicable(context, draftWithBranch)).toBe(true)
      expect(isEffectiveBuilderStep(context, draftWithBranch, 'feats')).toBe(true)
    },
  )

  it('treats spells as applicable for Magic Initiate on a non-caster', () => {
    const context = seedContext()
    const human = context.catalog.species.find((row) => row.slug === 'human')!
    const fighter = context.catalog.classes.find((row) => row.slug === 'fighter')!
    const magicInitiateId = `${RULESET}:magic-initiate`
    const originFeatSetId = `species:${human.id}:trait:versatile:grant:origin-feat`

    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      species: { speciesId: human.id },
      class: { classId: fighter.id, level: 1 },
      abilities: { scores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 } },
      choiceSelections: {
        [originFeatSetId]: [magicInitiateId],
      },
      featConfigurations: {},
    }
    const catalogIndex = indexCharacterBuildCatalog(context.catalog)
    const cohort = collectActiveCharacterGrants({
      draft,
      catalogIndex,
      characterClass: fighter,
      buildContext: context,
    })
    const originOccurrence = cohort.find(
      (row) => row.grant.kind === 'featChoice' && row.sources[0]?.grantId === 'versatile',
    )
    expect(originOccurrence).toBeDefined()

    const configuredDraft = {
      ...draft,
      featConfigurations: {
        [originOccurrence!.key]: {
          kind: 'magicInitiate' as const,
          list: 'wizard' as const,
          castingAbility: 'int' as const,
        },
      },
    }

    expect(resolveSpellStepApplicability(configuredDraft, context).kind).toBe('applicable')
  })

  it('treats spells as applicable for Blessed Warrior cantrip picks', () => {
    const context = seedContext()
    const paladin = context.catalog.classes.find((row) => row.slug === 'paladin')!
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: paladin.id, level: 2 },
      abilities: { scores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 } },
    }
    const catalogIndex = indexCharacterBuildCatalog(context.catalog)
    const cohort = collectActiveCharacterGrants({
      draft,
      catalogIndex,
      characterClass: paladin,
      buildContext: context,
    })
    const occurrence = fightingStyleExclusiveOccurrence(cohort)
    const configuredDraft = {
      ...draft,
      featConfigurations: {
        [occurrence.key]: {
          kind: 'exclusiveBranch' as const,
          optionId: 'blessed-warrior',
        },
      },
    }

    expect(resolveSpellStepApplicability(configuredDraft, context).kind).toBe('applicable')
  })

  it('does not require or auto-pick feats under quickNpc completeness', () => {
    const context = seedContext()
    const human = context.catalog.species.find((row) => row.slug === 'human')!
    const fighter = context.catalog.classes.find((row) => row.slug === 'fighter')!
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      species: { speciesId: human.id },
      class: { classId: fighter.id, level: 1 },
      abilities: { scores: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 } },
    }

    const quickResolution = resolveCharacterBuild(draft, context, { completeness: 'quickNpc' })
    expect(quickResolution.choices.status).toBe('ready')
    if (quickResolution.choices.status !== 'ready') return
    const featSets = quickResolution.choices.choiceSets.filter((set) => set.choiceType === 'feat')
    expect(featSets.length).toBeGreaterThan(0)
    expect(featSets.every((set) => !set.required)).toBe(true)

    const fullResolution = resolveCharacterBuild(draft, context, { completeness: 'full' })
    expect(fullResolution.choices.status).toBe('ready')
    if (fullResolution.choices.status !== 'ready') return
    expect(
      fullResolution.choices.choiceSets.some(
        (set) => set.choiceType === 'feat' && set.required === true,
      ),
    ).toBe(true)
  })

  it('blocks feats stepSubmit for incomplete exclusive decisions and feat configurations', () => {
    const context = seedContext()
    const paladin = context.catalog.classes.find((row) => row.slug === 'paladin')!
    const human = context.catalog.species.find((row) => row.slug === 'human')!
    const magicInitiateId = `${RULESET}:magic-initiate`
    const originFeatSetId = `species:${human.id}:trait:versatile:grant:origin-feat`

    const incompleteBranchDraft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: paladin.id, level: 2 },
      abilities: { scores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 } },
      currentStepId: 'feats' as const,
    }
    const branchValidation = validateCharacterBuild(incompleteBranchDraft, context, 'stepSubmit', {
      stepId: 'feats',
    })
    expect(branchValidation.ok).toBe(false)
    expect(branchValidation.issues.some((issue) => issue.code === 'feat_decision_incomplete')).toBe(
      true,
    )

    const incompleteConfigDraft = {
      ...createEmptyCharacterBuilderDraft(),
      species: { speciesId: human.id },
      class: { classId: paladin.id, level: 2 },
      abilities: { scores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 } },
      choiceSelections: {
        [originFeatSetId]: [magicInitiateId],
      },
      currentStepId: 'feats' as const,
    }
    const configValidation = validateCharacterBuild(incompleteConfigDraft, context, 'stepSubmit', {
      stepId: 'feats',
    })
    expect(configValidation.ok).toBe(false)
    expect(
      configValidation.issues.some((issue) => issue.code === 'feat_configuration_incomplete'),
    ).toBe(true)
  })
})
