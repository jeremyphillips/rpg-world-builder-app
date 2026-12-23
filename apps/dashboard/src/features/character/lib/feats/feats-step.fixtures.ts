import {
  collectActiveCharacterGrants,
  createEmptyCharacterBuilderDraft,
  indexCharacterBuildCatalog,
  resolutionChoiceSets,
  resolveCharacterBuild,
  sortFeatGrantOccurrences,
  validateCharacterBuild,
  type CharacterBuildContext,
  type CharacterBuildResolution,
  type CharacterBuildValidationIssue,
  type CharacterBuilderDraft,
} from '@rpg/contracts'

import { loadSeedClasses } from '@rpg/catalog/classes'
import { loadSeedFeats } from '@rpg/catalog/feats'
import { loadSeedSpecies } from '@rpg/catalog/species'

import { createPopulatedStandaloneBuilderContextFixture } from '../fixtures/character-builder-fixtures'

const SRD_RULESET = 'srd-cc-5.2.1'

export function createFeatsStepContextFixture(): CharacterBuildContext {
  return createPopulatedStandaloneBuilderContextFixture({
    catalog: {
      species: loadSeedSpecies(SRD_RULESET),
      classes: loadSeedClasses(SRD_RULESET),
      subclasses: [],
      spells: [],
      equipment: [],
      skillProficiencies: [],
      organizations: [],
      feats: loadSeedFeats(SRD_RULESET),
      languages: [],
    },
  })
}

function humanFighterBaseDraft(level = 1) {
  const context = createFeatsStepContextFixture()
  const catalogIndex = indexCharacterBuildCatalog(context.catalog)
  const human = catalogIndex.species.get(`${SRD_RULESET}:human`)
  const fighter = catalogIndex.classes.get(`${SRD_RULESET}:fighter`)
  const draft = {
    ...createEmptyCharacterBuilderDraft(),
    species: { speciesId: human?.id },
    class: { classId: fighter?.id, level },
    abilities: {
      method: 'manual' as const,
      scores: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
    },
  }
  return { context, catalogIndex, draft, human, fighter }
}

function featOccurrencesForDraft(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
  catalogIndex: ReturnType<typeof indexCharacterBuildCatalog>,
) {
  const characterClass = draft.class.classId
    ? catalogIndex.classes.get(draft.class.classId)
    : undefined
  const cohort = collectActiveCharacterGrants({
    draft,
    catalogIndex,
    characterClass,
    buildContext: context,
  })
  return sortFeatGrantOccurrences(
    cohort.filter(
      (row) => row.grant.kind === 'featChoice' || row.grant.kind === 'exclusiveGrantChoice',
    ),
    catalogIndex,
  )
}

export function createFeatsStepPartialHumanFighterFixture(): {
  resolution: CharacterBuildResolution
} {
  const { context, draft } = humanFighterBaseDraft(1)
  return { resolution: resolveCharacterBuild(draft, context) }
}

export function createFeatsStepFullHumanFighterFixture(): {
  resolution: CharacterBuildResolution
} {
  const { context, draft, catalogIndex } = humanFighterBaseDraft(1)
  const resolution = resolveCharacterBuild(draft, context)
  const choiceSets = resolutionChoiceSets(resolution) ?? []
  const occurrences = featOccurrencesForDraft(draft, context, catalogIndex)

  const origin = occurrences.find(
    (row) => row.grant.kind === 'featChoice' && row.sources[0]?.grantId === 'versatile',
  )
  const fightingStyle = occurrences.find(
    (row) =>
      row.grant.kind === 'featChoice' &&
      row.grant.category === 'fighting-style' &&
      row.sources[0]?.kind === 'classFeature',
  )

  if (!origin || origin.grant.kind !== 'featChoice' || !fightingStyle) {
    return { resolution }
  }

  const originChoiceSet = choiceSets.find((set) => set.label?.toLowerCase().includes('origin'))
  const fightingStyleChoiceSet = choiceSets.find((set) =>
    set.label?.toLowerCase().includes('fighting style'),
  )

  const draftWithSelections = {
    ...draft,
    choiceSelections: {
      ...(originChoiceSet ? { [originChoiceSet.id]: [`${SRD_RULESET}:skilled`] } : {}),
      ...(fightingStyleChoiceSet
        ? { [fightingStyleChoiceSet.id]: [`${SRD_RULESET}:defense`] }
        : {}),
    },
    featConfigurations: {
      [origin.key]: { kind: 'simple' as const },
      [fightingStyle.key]: { kind: 'simple' as const },
    },
  }

  return { resolution: resolveCharacterBuild(draftWithSelections, context) }
}

export function createFeatsStepConfiguredMagicInitiateFixture(): {
  resolution: CharacterBuildResolution
} {
  const { context, draft, catalogIndex } = humanFighterBaseDraft(1)
  const resolution = resolveCharacterBuild(draft, context)
  const choiceSets = resolutionChoiceSets(resolution) ?? []
  const occurrences = featOccurrencesForDraft(draft, context, catalogIndex)
  const origin = occurrences.find(
    (row) => row.grant.kind === 'featChoice' && row.sources[0]?.grantId === 'versatile',
  )
  const originChoiceSet = choiceSets.find((set) => set.label?.toLowerCase().includes('origin'))

  if (!origin || !originChoiceSet) return { resolution }

  const draftWithMagicInitiate = {
    ...draft,
    choiceSelections: {
      [originChoiceSet.id]: [`${SRD_RULESET}:magic-initiate`],
    },
    featConfigurations: {
      [origin.key]: {
        kind: 'magicInitiate' as const,
        list: 'wizard' as const,
        castingAbility: 'int' as const,
      },
    },
  }

  return { resolution: resolveCharacterBuild(draftWithMagicInitiate, context) }
}

export function createFeatsStepPaladinExclusiveBranchFixture(): {
  resolution: CharacterBuildResolution
} {
  const context = createFeatsStepContextFixture()
  const catalogIndex = indexCharacterBuildCatalog(context.catalog)
  const paladin = catalogIndex.classes.get(`${SRD_RULESET}:paladin`)
  const draft = {
    ...createEmptyCharacterBuilderDraft(),
    class: { classId: paladin?.id, level: 2 },
    abilities: {
      method: 'manual' as const,
      scores: { str: 15, dex: 12, con: 14, int: 10, wis: 13, cha: 11 },
    },
  }
  return { resolution: resolveCharacterBuild(draft, context) }
}

export function createFeatsStepRepeatedAsiFixture(): {
  resolution: CharacterBuildResolution
} {
  const { context, draft, catalogIndex } = humanFighterBaseDraft(6)
  const resolution = resolveCharacterBuild(draft, context)
  const choiceSets = resolutionChoiceSets(resolution) ?? []
  const occurrences = featOccurrencesForDraft(draft, context, catalogIndex)
  const level4 = occurrences.find(
    (row) =>
      row.grant.kind === 'featChoice' &&
      row.unlockLevel === 4 &&
      row.sources[0]?.kind === 'classFeature',
  )
  const level4GrantId = level4?.sources[0]?.grantId
  const level4ChoiceSet = choiceSets.find(
    (set) =>
      set.choiceType === 'feat' &&
      level4GrantId !== undefined &&
      set.id.includes(`feature:${level4GrantId}:grant:`),
  )

  if (!level4 || !level4ChoiceSet) return { resolution }

  const draftWithOneAsi: CharacterBuilderDraft = {
    ...draft,
    choiceSelections: {
      [level4ChoiceSet.id]: [`${SRD_RULESET}:ability-score-improvement`],
    },
    featConfigurations: {
      [level4.key]: {
        kind: 'abilityScoreImprovement',
        mode: 'plus2',
        abilities: ['str'],
      },
    },
  }

  return { resolution: resolveCharacterBuild(draftWithOneAsi, context) }
}

export function createFeatsStepWizardAsiFixture(): {
  resolution: CharacterBuildResolution
} {
  const context = createFeatsStepContextFixture()
  const catalogIndex = indexCharacterBuildCatalog(context.catalog)
  const wizard = catalogIndex.classes.get(`${SRD_RULESET}:wizard`)
  const draft = {
    ...createEmptyCharacterBuilderDraft(),
    class: { classId: wizard?.id, level: 4 },
    abilities: {
      method: 'manual' as const,
      scores: { str: 8, dex: 14, con: 13, int: 15, wis: 12, cha: 10 },
    },
  }
  return { resolution: resolveCharacterBuild(draft, context) }
}

export function createFeatsStepEmptyFixture(): { resolution: CharacterBuildResolution } {
  const context = createFeatsStepContextFixture()
  const catalogIndex = indexCharacterBuildCatalog(context.catalog)
  const elf = catalogIndex.species.get(`${SRD_RULESET}:elf`)
  const wizard = catalogIndex.classes.get(`${SRD_RULESET}:wizard`)
  const draft = {
    ...createEmptyCharacterBuilderDraft(),
    species: { speciesId: elf?.id },
    class: { classId: wizard?.id, level: 1 },
    abilities: {
      method: 'manual' as const,
      scores: { str: 8, dex: 14, con: 13, int: 15, wis: 12, cha: 10 },
    },
  }
  return { resolution: resolveCharacterBuild(draft, context) }
}

/** Feats-step `stepSubmit` issues for the partial human fighter fixture (Storybook error state). */
export const featsStepValidationIssues: CharacterBuildValidationIssue[] = (() => {
  const { context, draft } = humanFighterBaseDraft(1)
  return validateCharacterBuild(draft, context, 'stepSubmit', { stepId: 'feats' }).issues
})()
