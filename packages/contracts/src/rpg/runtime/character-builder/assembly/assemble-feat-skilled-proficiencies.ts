import type {
  CharacterSkillProficiencyEntry,
  CharacterToolProficiencyEntry,
} from '../../character/sheet/proficiencies'
import type { ChoiceSet } from '../choice-set'
import type { CharacterBuildCatalogIndex } from '../context'
import type { CharacterBuilderDraft } from '../draft/draft'
import { SKILLED_PROFICIENCY_CHOICE_SET_SLOT_SUFFIX } from '../resolvers/feats/resolve-feat-creation-proficiency-choices'
import { selectionSourceFromChoiceSet } from './selection-source-from-choice-set'
import { resolveToolIdFromOption } from './assemble-tool-proficiencies'

export function isSkilledFeatProficiencyChoiceSet(choiceSet: ChoiceSet): boolean {
  return (
    choiceSet.choiceType === 'skillProficiency' &&
    choiceSet.id.includes(SKILLED_PROFICIENCY_CHOICE_SET_SLOT_SUFFIX)
  )
}

export function assembleFeatSkilledProficiencyEntries(
  draft: CharacterBuilderDraft,
  catalogIndex: CharacterBuildCatalogIndex,
  choiceSets: readonly ChoiceSet[],
): {
  skills: CharacterSkillProficiencyEntry[]
  tools: CharacterToolProficiencyEntry[]
} {
  const skills: CharacterSkillProficiencyEntry[] = []
  const tools: CharacterToolProficiencyEntry[] = []

  for (const choiceSet of choiceSets) {
    if (!isSkilledFeatProficiencyChoiceSet(choiceSet)) continue

    const sources = selectionSourceFromChoiceSet(choiceSet)
    const selections = draft.choiceSelections[choiceSet.id] ?? []

    for (const optionId of selections) {
      const toolId = resolveToolIdFromOption(optionId, catalogIndex)
      if (toolId) {
        tools.push({
          toolId,
          rank: 'proficient',
          sources,
        })
        continue
      }

      const skillRow = catalogIndex.skillProficiencies.get(optionId)
      skills.push({
        skill: skillRow?.slug ?? optionId,
        rank: 'proficient',
        sources,
      })
    }
  }

  return { skills, tools }
}
