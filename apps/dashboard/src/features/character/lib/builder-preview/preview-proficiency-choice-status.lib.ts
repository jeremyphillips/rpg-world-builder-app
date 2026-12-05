import {
  resolveChoiceSetStatuses,
  sumRequiredChoiceSetRemainingCountsForType,
  type CharacterBuilderDraft,
  type ChoiceSet,
  type ChoiceType,
} from '@rpg/contracts'

const PROFICIENCY_PREVIEW_CHOICE_TYPES = [
  'skillProficiency',
  'language',
  'toolProficiency',
] as const satisfies readonly ChoiceType[]

export type ProficiencyPreviewChoiceType = (typeof PROFICIENCY_PREVIEW_CHOICE_TYPES)[number]

export function isProficiencyPreviewChoiceType(
  choiceType: ChoiceType,
): choiceType is ProficiencyPreviewChoiceType {
  return (PROFICIENCY_PREVIEW_CHOICE_TYPES as readonly ChoiceType[]).includes(choiceType)
}

export function sumProficiencyPreviewRemainingCount(
  choiceSets: readonly ChoiceSet[],
  draft: CharacterBuilderDraft,
  choiceType: ProficiencyPreviewChoiceType,
): number {
  const statuses = resolveChoiceSetStatuses(choiceSets, draft.choiceSelections)
  return sumRequiredChoiceSetRemainingCountsForType(choiceSets, statuses, choiceType)
}
