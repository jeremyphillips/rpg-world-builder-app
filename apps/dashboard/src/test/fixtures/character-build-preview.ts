import {
  buildCharacterPreviewFromResolution,
  createEmptyCharacterBuilderDraft,
  finalizePcCharacterBuild,
  resolutionChoiceSets,
  resolveCharacterBuild,
  type CharacterBuildContext,
  type CharacterBuilderDraft,
  type CharacterBuildPreview,
  type CharacterBuildResolution,
  type ChoiceSet,
} from '@rpg/contracts'

import { pickFeat, pickSkillProficiency } from '@/test/fixtures/pick'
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
      feats: [pickFeat('defense')],
    }),
  })
  const seedDraft = {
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
  const choiceSelections: Record<string, string[]> = { ...seedDraft.choiceSelections }
  const resolutionForFill = resolveCharacterBuild(seedDraft, context)
  for (const choiceSet of resolutionChoiceSets(resolutionForFill) ?? []) {
    if (choiceSet.min <= 0) continue
    if (choiceSelections[choiceSet.id]?.length) continue
    choiceSelections[choiceSet.id] = choiceSet.options
      .slice(0, choiceSet.min)
      .map((option) => option.id)
  }
  const draft = { ...seedDraft, choiceSelections }
  finalizePcCharacterBuild(draft, context)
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
