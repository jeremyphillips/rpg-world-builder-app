import {
  buildCharacterPreviewFromResolution,
  createEmptyCharacterBuilderDraft,
  resolutionChoiceSets,
  resolveCharacterBuild,
  type CharacterBuildContext,
  type CharacterBuilderDraft,
  type CharacterBuildPreview,
  type CharacterBuildResolution,
  type ChoiceSet,
} from '@rpg/contracts'

import { pickSkillProficiency } from '@/test/fixtures/pick'
import { makeCharacterBuildCatalog } from '@/test/fixtures/factories/additional/character-build-catalog'
import { storedFighterClassStored } from '@/test/fixtures/factories/additional/class-stored'

import { createPopulatedStandaloneBuilderContextFixture } from '@/features/character/lib/fixtures/character-builder-fixtures'

/** Populated standalone context + draft that passes `finalSubmit` validation. */
export function createStandaloneFinalSubmitFixture(): {
  context: CharacterBuildContext
  draft: CharacterBuilderDraft
  resolution: CharacterBuildResolution
} {
  const context = createPopulatedStandaloneBuilderContextFixture({
    catalog: makeCharacterBuildCatalog({
      classes: [
        {
          ...storedFighterClassStored,
          characterCreation: {
            proficiencies: {
              skills: {
                choices: [{ id: 'class-skills', choose: 2, from: ['athletics', 'acrobatics'] }],
              },
            },
          },
        },
      ],
      skillProficiencies: [pickSkillProficiency('athletics'), pickSkillProficiency('acrobatics')],
    }),
  })
  const draft = {
    ...createEmptyCharacterBuilderDraft(),
    identity: { name: 'Verna', alignment: 'ng' as const, gender: 'female' as const },
    species: { speciesId: 'srd-cc-5.2.1:dwarf' },
    class: { classId: 'srd-cc-5.2.1:fighter', level: 1 as const },
    abilities: {
      method: 'standard-array' as const,
      scores: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
    },
    choiceSelections: {
      'class:srd-cc-5.2.1:fighter:class-skills': [
        'srd-cc-5.2.1:athletics',
        'srd-cc-5.2.1:acrobatics',
      ],
      'ruleset:srd-cc-5.2.1:origin-languages': ['elvish', 'dwarvish'],
    },
  }
  const resolution = resolveCharacterBuild(draft, context)
  return { context, draft, resolution }
}

export function resolveCharacterBuildPreviewFixture(
  draft: CharacterBuilderDraft,
  context: CharacterBuildContext,
): {
  resolution: CharacterBuildResolution
  preview: CharacterBuildPreview
  resolvedChoiceSets: readonly ChoiceSet[]
} {
  const resolution = resolveCharacterBuild(draft, context)
  return {
    resolution,
    preview: buildCharacterPreviewFromResolution(resolution),
    resolvedChoiceSets: resolutionChoiceSets(resolution) ?? [],
  }
}
