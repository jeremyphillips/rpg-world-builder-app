import {
  sumRequiredChoiceSetRemainingCountsForType,
  type ChoiceSet,
  type ChoiceSetStatus,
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
  statuses: readonly ChoiceSetStatus[],
  choiceType: ProficiencyPreviewChoiceType,
): number {
  return sumRequiredChoiceSetRemainingCountsForType(choiceSets, statuses, choiceType)
}
