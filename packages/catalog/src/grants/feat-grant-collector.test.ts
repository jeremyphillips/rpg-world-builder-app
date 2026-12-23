import { describe, expect, it } from 'vitest'
import { createEmptyCharacterBuilderDraft, indexCharacterBuildCatalog } from '@rpg/contracts'
import {
  builderTestRules,
  createCharacterBuildContext,
  startingWealthSeed,
} from '../../../contracts/src/rpg/runtime/character-builder/__tests__/fixtures/test-fixtures'
import { resolveCharacterCreationPatch } from '@rpg/contracts'
import {
  collectActiveCharacterGrants,
  type ActiveGrantOccurrence,
} from '../../../contracts/src/rpg/runtime/character-builder/resolvers/grants/collect-active-character-grants'
import { resolveChoiceSetsFromActiveCohort } from '../../../contracts/src/rpg/runtime/character-builder/resolvers/grants/active-grant-choice-sets'
import type { ChoiceSet } from '../../../contracts/src/rpg/runtime/character-builder/choice-set'

import { loadSeedClasses, loadSeedSubclasses } from '../classes'
import { loadSeedFeats } from '../feats'
import { loadSeedSpecies } from '../species'

const RULESET = 'srd-cc-5.2.1'

function buildCatalogIndex() {
  return indexCharacterBuildCatalog({
    species: loadSeedSpecies(RULESET),
    classes: loadSeedClasses(RULESET),
    subclasses: loadSeedSubclasses(RULESET),
    spells: [],
    equipment: [],
    skillProficiencies: [],
    organizations: [],
    feats: loadSeedFeats(RULESET),
    languages: [],
  })
}

describe('feat grant collector production path', () => {
  const catalogIndex = buildCatalogIndex()
  const fighter = catalogIndex.classes.get(`${RULESET}:fighter`)!
  const wizard = catalogIndex.classes.get(`${RULESET}:wizard`)!
  const paladin = catalogIndex.classes.get(`${RULESET}:paladin`)!
  const champion = catalogIndex.subclasses.get(`${RULESET}:champion`)!

  it('emits separate ASI feat choices at fighter level 4 and level 6', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighter.id, level: 6 },
    }
    const cohort = collectActiveCharacterGrants({ draft, catalogIndex, characterClass: fighter })
    const asiGrants = cohort.filter(
      (row) => row.grant.kind === 'featChoice' && row.grant.id === 'general-feat',
    )
    expect(asiGrants.map((row) => row.sources[0]?.grantId)).toEqual([
      'ability-score-improvement-4',
      'ability-score-improvement-6',
    ])
  })

  it('blocks paladin ASI from repeating Defense via exclusive fighting style branch', () => {
    const defenseId = `${RULESET}:defense`
    const baseDraft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: paladin.id, level: 4 },
      abilities: { scores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 } },
    }
    const cohort = collectActiveCharacterGrants({
      draft: baseDraft,
      catalogIndex,
      characterClass: paladin,
    })
    const fightingStyleOccurrence = cohort.find(
      (row) =>
        row.grant.kind === 'exclusiveGrantChoice' &&
        row.grant.id === 'fighting-style-exclusive' &&
        row.sources[0]?.grantId === 'fighting-style',
    )
    expect(fightingStyleOccurrence).toBeDefined()

    const draftWithBranch = {
      ...baseDraft,
      featConfigurations: {
        [fightingStyleOccurrence!.key]: {
          kind: 'exclusiveBranch' as const,
          optionId: 'fighting-style-feat',
        },
      },
    }
    const branchSets = resolveChoiceSetsFromActiveCohort(cohort, catalogIndex, {
      draft: draftWithBranch,
      characterClass: paladin,
    })
    const fightingStyleFeatSet = branchSets.find(
      (set) =>
        set.choiceType === 'feat' &&
        set.id.includes(
          'feature:fighting-style:grant:fighting-style-exclusive:option:fighting-style-feat',
        ),
    )
    expect(fightingStyleFeatSet).toBeDefined()

    const draft = {
      ...draftWithBranch,
      choiceSelections: {
        [fightingStyleFeatSet!.id]: [defenseId],
      },
    }
    const choiceSets = resolveChoiceSetsFromActiveCohort(cohort, catalogIndex, {
      draft,
      characterClass: paladin,
    })
    const asiLevelFour = choiceSets.find(
      (set) =>
        set.choiceType === 'feat' &&
        set.id === `class:${paladin.id}:feature:ability-score-improvement-4:grant:general-feat`,
    )
    expect(asiLevelFour?.options.some((option) => option.id === defenseId)).toBe(false)
  })

  it('keeps Defense out of a wizard level 4 ASI pool without Fighting Style', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: wizard.id, level: 4 },
      abilities: { scores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 } },
    }
    const cohort = collectActiveCharacterGrants({ draft, catalogIndex, characterClass: wizard })
    const choiceSets = resolveChoiceSetsFromActiveCohort(cohort, catalogIndex, {
      draft,
      characterClass: wizard,
    })
    const asi = choiceSets.find(
      (set) => set.choiceType === 'feat' && set.label?.includes('General'),
    )
    const defenseId = `${RULESET}:defense`
    expect(asi?.options.some((option) => option.id === defenseId)).toBe(false)
  })

  it('blocks champion from repeating an already taken fighting style', () => {
    const baseDraft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighter.id, subclassId: champion!.id, level: 7 },
      abilities: { scores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 } },
    }
    const cohort = collectActiveCharacterGrants({
      draft: baseDraft,
      catalogIndex,
      characterClass: fighter,
    })
    const previewSets = resolveChoiceSetsFromActiveCohort(cohort, catalogIndex, {
      draft: baseDraft,
      characterClass: fighter,
    })
    const fighterStyle = previewSets.find((set) => set.id.includes('feature:fighting-style:grant'))
    expect(fighterStyle).toBeDefined()

    const draft = {
      ...baseDraft,
      choiceSelections: {
        [fighterStyle!.id]: [`${RULESET}:defense`],
      },
    }
    const choiceSets = resolveChoiceSetsFromActiveCohort(cohort, catalogIndex, {
      draft,
      characterClass: fighter,
    })
    const championStyle = choiceSets.find((set) =>
      set.id.includes('feature:additional-fighting-style:grant'),
    )
    const defenseId = `${RULESET}:defense`
    expect(championStyle?.options.some((option) => option.id === defenseId)).toBe(false)
  })

  it('keeps Grappler unavailable at fighter level 4 when Strength and Dexterity are 12', () => {
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      class: { classId: fighter.id, level: 4 },
      abilities: { scores: { str: 12, dex: 12, con: 10, int: 10, wis: 10, cha: 10 } },
    }
    const cohort = collectActiveCharacterGrants({ draft, catalogIndex, characterClass: fighter })
    const choiceSets = resolveChoiceSetsFromActiveCohort(cohort, catalogIndex, {
      draft,
      characterClass: fighter,
    })
    const asi = choiceSets.find(
      (set) => set.choiceType === 'feat' && set.label?.includes('General'),
    )
    const grapplerId = `${RULESET}:grappler`
    expect(asi?.options.some((option) => option.id === grapplerId)).toBe(false)
  })

  it('rejects a second Wizard Magic Initiate list while permitting a distinct list', () => {
    const magicInitiateId = `${RULESET}:magic-initiate`
    const human = catalogIndex.species.get(`${RULESET}:human`)!

    function featOccurrence(
      cohort: readonly ActiveGrantOccurrence[],
      match: (row: ActiveGrantOccurrence) => boolean,
    ): ActiveGrantOccurrence {
      const row = cohort.find(
        (candidate) => candidate.grant.kind === 'featChoice' && match(candidate),
      )
      expect(row).toBeDefined()
      return row!
    }

    function generalFeatChoiceSet(
      choiceSets: ChoiceSet[],
      featureId: string,
    ): ChoiceSet | undefined {
      return choiceSets.find(
        (set) =>
          set.choiceType === 'feat' &&
          set.id === `class:${fighter.id}:feature:${featureId}:grant:general-feat`,
      )
    }

    const originFeatSetId = `species:${human.id}:trait:versatile:grant:origin-feat`

    const levelFourDraft = {
      ...createEmptyCharacterBuilderDraft(),
      species: { speciesId: human.id },
      class: { classId: fighter.id, level: 4 },
      abilities: { scores: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 } },
      choiceSelections: {
        [originFeatSetId]: [magicInitiateId],
      },
      featConfigurations: {},
    }
    const levelFourCohort = collectActiveCharacterGrants({
      draft: levelFourDraft,
      catalogIndex,
      characterClass: fighter,
    })
    const originOccurrence = featOccurrence(
      levelFourCohort,
      (row) => row.sources[0]?.kind === 'speciesTrait' && row.sources[0]?.grantId === 'versatile',
    )
    levelFourDraft.featConfigurations = {
      [originOccurrence.key]: {
        kind: 'magicInitiate' as const,
        list: 'wizard' as const,
        castingAbility: 'int' as const,
      },
    }

    const distinctListChoiceSets = resolveChoiceSetsFromActiveCohort(
      levelFourCohort,
      catalogIndex,
      {
        draft: levelFourDraft,
        characterClass: fighter,
      },
    )
    const asiLevelFour = generalFeatChoiceSet(distinctListChoiceSets, 'ability-score-improvement-4')
    expect(asiLevelFour?.options.some((option) => option.id === magicInitiateId)).toBe(true)

    const levelEightDraft = {
      ...levelFourDraft,
      class: { classId: fighter.id, level: 8 },
      choiceSelections: {
        ...levelFourDraft.choiceSelections,
        [`class:${fighter.id}:feature:ability-score-improvement-4:grant:general-feat`]: [
          magicInitiateId,
        ],
        [`class:${fighter.id}:feature:ability-score-improvement-6:grant:general-feat`]: [
          magicInitiateId,
        ],
      },
    }
    const levelEightCohort = collectActiveCharacterGrants({
      draft: levelEightDraft,
      catalogIndex,
      characterClass: fighter,
    })
    const asiFourOccurrence = featOccurrence(
      levelEightCohort,
      (row) => row.sources[0]?.grantId === 'ability-score-improvement-4',
    )
    const asiSixOccurrence = featOccurrence(
      levelEightCohort,
      (row) => row.sources[0]?.grantId === 'ability-score-improvement-6',
    )
    levelEightDraft.featConfigurations = {
      ...levelFourDraft.featConfigurations,
      [asiFourOccurrence.key]: {
        kind: 'magicInitiate' as const,
        list: 'cleric' as const,
        castingAbility: 'wis' as const,
      },
      [asiSixOccurrence.key]: {
        kind: 'magicInitiate' as const,
        list: 'druid' as const,
        castingAbility: 'wis' as const,
      },
    }

    const exhaustedListChoiceSets = resolveChoiceSetsFromActiveCohort(
      levelEightCohort,
      catalogIndex,
      {
        draft: levelEightDraft,
        characterClass: fighter,
      },
    )
    const asiLevelEight = generalFeatChoiceSet(
      exhaustedListChoiceSets,
      'ability-score-improvement-8',
    )
    expect(asiLevelEight?.options.some((option) => option.id === magicInitiateId)).toBe(false)
  })

  it('includes Human Origin feat at level 0 only when retainSpeciesTraits is true', () => {
    const human = catalogIndex.species.get(`${RULESET}:human`)!
    const draft = {
      ...createEmptyCharacterBuilderDraft(),
      species: { speciesId: human.id },
      class: { level: 0 },
    }
    const retainContext = createCharacterBuildContext({
      catalog: {
        species: loadSeedSpecies(RULESET),
        classes: loadSeedClasses(RULESET),
        subclasses: loadSeedSubclasses(RULESET),
        spells: [],
        equipment: [],
        skillProficiencies: [],
        organizations: [],
        feats: loadSeedFeats(RULESET),
        languages: [],
      },
      characterCreationRules: {
        ...builderTestRules,
        ...resolveCharacterCreationPatch(
          { levelZeroNpcs: { enabled: true, retainSpeciesTraits: true } },
          startingWealthSeed,
        ),
      },
    })

    const withoutRetain = collectActiveCharacterGrants({ draft, catalogIndex })
    const originWithout = resolveChoiceSetsFromActiveCohort(withoutRetain, catalogIndex, { draft })
    expect(
      originWithout.some(
        (set) => set.choiceType === 'feat' && set.label?.toLowerCase().includes('origin'),
      ),
    ).toBe(false)

    const withRetain = collectActiveCharacterGrants({
      draft,
      catalogIndex,
      buildContext: retainContext,
    })
    const originWith = resolveChoiceSetsFromActiveCohort(withRetain, catalogIndex, { draft })
    expect(
      originWith.some(
        (set) => set.choiceType === 'feat' && set.label?.toLowerCase().includes('origin'),
      ),
    ).toBe(true)
  })
})
