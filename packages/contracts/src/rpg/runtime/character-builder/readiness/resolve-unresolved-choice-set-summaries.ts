import { formatFieldMessage } from '../../../../validation/define-message'

import { characterBuilderValidationMessages } from '../messages/character-builder-messages'
import type { ChoiceSet } from '../choice-set'
import type { CharacterBuilderDraft } from '../draft/draft'
import type { CharacterBuilderStepId } from '../../../character-builder/step-ids'
import { getBuilderStepLabel, getChoiceSetStepId } from '../steps'
import { choiceSetStatusById, resolveChoiceSetStatuses } from '../resolution/choice-set-status'

export type UnresolvedChoiceSetSummary = {
  choiceSetId: string
  label: string
  stepId: CharacterBuilderStepId
  stepLabel: string
  min: number
  max: number
  selectedCount: number
  message: string
}

/**
 * Summarizes every required ChoiceSet that is still blocking on the draft.
 * Used by the Review step and detail projection.
 */
export function resolveUnresolvedChoiceSetSummaries(
  draft: CharacterBuilderDraft,
  choiceSets: readonly ChoiceSet[],
): UnresolvedChoiceSetSummary[] {
  const statuses = choiceSetStatusById(resolveChoiceSetStatuses(choiceSets, draft.choiceSelections))

  return choiceSets
    .filter((choiceSet) => {
      if (!choiceSet.required) return false
      return statuses.get(choiceSet.id)?.blocking ?? true
    })
    .map((choiceSet) => {
      const stepId = getChoiceSetStepId(choiceSet)
      const status = statuses.get(choiceSet.id)
      const selectedCount = status?.validSelectedIds.length ?? 0

      return {
        choiceSetId: choiceSet.id,
        label: choiceSet.label,
        stepId,
        stepLabel: getBuilderStepLabel(stepId),
        min: choiceSet.min,
        max: choiceSet.max,
        selectedCount,
        message: formatFieldMessage(
          characterBuilderValidationMessages.choiceSetUnsatisfied({
            label: choiceSet.label,
            min: choiceSet.min,
          }),
        ),
      }
    })
}
