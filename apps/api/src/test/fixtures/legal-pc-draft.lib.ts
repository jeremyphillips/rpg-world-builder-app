import {
  createEmptyCharacterBuilderDraft,
  finalizePcCharacterBuild,
  ORIGIN_LANGUAGES_CHOICE_ID,
  resolveCharacterBuild,
  resolutionChoiceSets,
  type CharacterBuilderDraft,
  type CharacterBuildContext,
} from '@rpg/contracts'

import { resolveStandalonePcBuildContext } from '../../features/character/lib/resolve-standalone-pc-build-context.lib'

function seedDraft(): CharacterBuilderDraft {
  return {
    ...createEmptyCharacterBuilderDraft(),
    identity: {
      name: 'Verna',
      alignment: 'ng',
      gender: 'female',
      narrative: { backstory: 'A veteran soldier.' },
    },
    species: { speciesId: 'srd-cc-5.2.1:dwarf' },
    class: { classId: 'srd-cc-5.2.1:fighter', level: 1 },
    abilities: {
      method: 'standard-array',
      scores: { str: 15, dex: 14, con: 13, int: 12, wis: 10, cha: 8 },
    },
    choiceSelections: {
      [`ruleset:srd-cc-5.2.1:${ORIGIN_LANGUAGES_CHOICE_ID}`]: ['elvish', 'dwarvish'],
    },
  }
}

/** Fills required choice sets from a resolved standalone context so finalSubmit succeeds. */
export function buildLegalStandalonePcDraft(context: CharacterBuildContext): CharacterBuilderDraft {
  const draft = seedDraft()
  const resolution = resolveCharacterBuild(draft, context)
  const choiceSets = resolutionChoiceSets(resolution) ?? []

  const choiceSelections: Record<string, string[]> = { ...draft.choiceSelections }

  for (const choiceSet of choiceSets) {
    if (choiceSet.min <= 0) continue
    if (choiceSelections[choiceSet.id]?.length) continue

    choiceSelections[choiceSet.id] = choiceSet.options
      .slice(0, choiceSet.min)
      .map((option) => option.id)
  }

  const finalizedDraft = { ...draft, choiceSelections }
  finalizePcCharacterBuild(finalizedDraft, context)
  return finalizedDraft
}

let cachedStandaloneDraft: CharacterBuilderDraft | undefined

export function minimalLegalStandalonePcDraft(): CharacterBuilderDraft {
  if (!cachedStandaloneDraft) {
    const context = resolveStandalonePcBuildContext('srd-cc-5.2.1')
    cachedStandaloneDraft = buildLegalStandalonePcDraft(context)
  }
  return structuredClone(cachedStandaloneDraft)
}
