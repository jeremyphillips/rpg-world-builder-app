import type { CharacterBuildCompleteness } from '../build-completeness'
import type { ChoiceSet } from '../choice-set'

/** Marks feat ChoiceSets required only under the full builder completeness policy. */
export function applyChoiceSetCompletenessPolicy(
  choiceSets: readonly ChoiceSet[],
  completeness: CharacterBuildCompleteness,
): ChoiceSet[] {
  if (completeness !== 'full') return [...choiceSets]

  return choiceSets.map((choiceSet) =>
    choiceSet.choiceType === 'feat' ? { ...choiceSet, required: true } : choiceSet,
  )
}
