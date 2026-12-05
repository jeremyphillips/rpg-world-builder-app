import {
  ABILITY_IDS,
  buildCharacterPreviewFromResolution,
  createEmptyCharacterBuilderDraft,
  resolveCharacterBuild,
  resolutionChoiceSets,
  resolveProficiencyStepModel,
  type CharacterBuildContext,
  type CharacterBuilderDraft,
  type CharacterBuildPreview,
  type StandaloneBuildContext,
} from '@rpg/contracts'

import { pickSkillProficiency, pickSpecies } from '@/test/fixtures/pick'
import { makeClassStored } from '@/test/fixtures/factories/additional/class-stored'

import {
  createPopulatedStandaloneBuilderContextFixture,
  createStandaloneBuilderContextFixture,
} from '../fixtures/character-builder-fixtures'

export const PROFICIENCIES_STEP_STALE_SKILL_OPTION_ID = 'removed-skill' as const

const proficienciesStepLanguages = [
  {
    id: 'common',
    label: 'Common',
    description: 'Trade language.',
    category: 'standard',
  },
  {
    id: 'elvish',
    label: 'Elvish',
    description: 'Elven language.',
    category: 'standard',
  },
  {
    id: 'dwarvish',
    label: 'Dwarvish',
    description: 'Dwarven language.',
    category: 'standard',
  },
] as const

export const proficienciesStepStealthSkill = pickSkillProficiency('stealth')

export const proficienciesStepAcrobaticsSkill = pickSkillProficiency('acrobatics')

export const proficienciesStepPerceptionSkill = pickSkillProficiency('perception')

export const proficienciesStepRogueClass = makeClassStored({
  slug: 'rogue',
  name: 'Rogue',
  primaryAbilities: ['dex'],
  hitDie: 8,
  proficiencies: {
    savingThrows: ['dex', 'int'],
    armor: { categories: ['light'], items: [] },
    weapons: { categories: ['simple', 'martial'], items: [] },
    tools: { categories: [], items: ['thieves-tools'] },
    skills: { categories: [], items: [] },
  },
  characterCreation: {
    proficiencies: {
      skills: {
        choices: [
          {
            id: 'class-skills',
            label: 'Rogue Skills',
            choose: 2,
            from: ['acrobatics', 'stealth', 'perception'],
          },
        ],
      },
    },
  },
  features: [],
})

export const proficienciesStepDwarfSpecies = pickSpecies('dwarf')

export function createEmptyProficienciesStepPreviewFixture(): CharacterBuildPreview {
  return {
    abilityScores: {},
    proficiencyBonus: undefined,
    maxHp: undefined,
    ac: { status: 'unavailable', reason: 'missing-input' },
    savingThrows: ABILITY_IDS.map((ability) => ({
      ability,
      bonus: undefined,
      proficient: false,
    })),
    skills: [],
    spellcasting: null,
    proficiencies: {
      skills: [],
      tools: [],
      languages: [],
      weapons: [],
      armor: [],
    },
    equipmentSummary: [],
    startingEquipmentPending: false,
    unresolvedChoiceSetIds: [],
    warnings: [],
  }
}

export function createProficienciesStepRogueContextFixture(
  overrides: Partial<StandaloneBuildContext> = {},
): CharacterBuildContext {
  return createStandaloneBuilderContextFixture({
    catalog: {
      species: [proficienciesStepDwarfSpecies],
      classes: [proficienciesStepRogueClass],
      spells: [],
      equipment: [],
      skillProficiencies: [
        proficienciesStepStealthSkill,
        proficienciesStepAcrobaticsSkill,
        proficienciesStepPerceptionSkill,
      ],
      organizations: [],
      feats: [],
      languages: [...proficienciesStepLanguages],
    },
    ...overrides,
  })
}

export function createProficienciesStepRogueDraftFixture(
  overrides: Partial<CharacterBuilderDraft> = {},
): CharacterBuilderDraft {
  return {
    ...createEmptyCharacterBuilderDraft(),
    class: { classId: proficienciesStepRogueClass.id, level: 1 },
    ...overrides,
  }
}

export function createProficienciesStepRogueFixture(
  draftOverrides: Partial<CharacterBuilderDraft> = {},
) {
  const context = createProficienciesStepRogueContextFixture()
  const draft = createProficienciesStepRogueDraftFixture(draftOverrides)
  const resolution = resolveCharacterBuild(draft, context)
  const resolvedChoiceSets = resolutionChoiceSets(resolution) ?? []
  const preview = buildCharacterPreviewFromResolution(resolution)
  const model = resolveProficiencyStepModel({
    draft,
    context,
    preview,
    choiceSets: resolvedChoiceSets,
  })

  return { context, draft, resolution, resolvedChoiceSets, preview, model }
}

export function createProficienciesStepOriginLanguagesFixture() {
  const context = createPopulatedStandaloneBuilderContextFixture()
  const draft = createEmptyCharacterBuilderDraft()
  const resolution = resolveCharacterBuild(draft, context)
  const resolvedChoiceSets = resolutionChoiceSets(resolution) ?? []
  const preview = buildCharacterPreviewFromResolution(resolution)
  const model = resolveProficiencyStepModel({
    draft,
    context,
    preview,
    choiceSets: resolvedChoiceSets,
  })

  return { context, draft, resolution, resolvedChoiceSets, preview, model }
}

export function createProficienciesStepRogueWithSkillSelectionsFixture(
  skillIds: readonly string[] = [
    proficienciesStepStealthSkill.id,
    proficienciesStepAcrobaticsSkill.id,
  ],
) {
  const base = createProficienciesStepRogueFixture()
  const skillChoiceSetId = base.resolvedChoiceSets.find(
    (choiceSet) => choiceSet.choiceType === 'skillProficiency',
  )!.id

  return createProficienciesStepRogueFixture({
    choiceSelections: {
      [skillChoiceSetId]: [...skillIds],
    },
  })
}

export function createProficienciesStepRogueWithStaleSkillFixture() {
  const base = createProficienciesStepRogueFixture()
  const skillChoiceSetId = base.resolvedChoiceSets.find(
    (choiceSet) => choiceSet.choiceType === 'skillProficiency',
  )!.id

  return createProficienciesStepRogueFixture({
    choiceSelections: {
      [skillChoiceSetId]: [
        proficienciesStepStealthSkill.id,
        PROFICIENCIES_STEP_STALE_SKILL_OPTION_ID,
      ],
    },
  })
}
