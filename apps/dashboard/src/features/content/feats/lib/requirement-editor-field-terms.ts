import {
  fieldValidationMessages,
  formatFieldMessage,
  getTermSentenceForm,
  REQUIREMENT_CONDITION_TYPE_TERM,
} from '@rpg/contracts'

import { vocabularyFieldLabel } from '@/features/vocabulary'

/** Sentence-case field label for the prerequisite condition type select. */
export const requirementConditionTypeLabel = vocabularyFieldLabel(REQUIREMENT_CONDITION_TYPE_TERM)

/** Tier-1 required single-select message for the condition type field. */
export function requirementConditionTypeRequiredSelectMessage(): string {
  return formatFieldMessage(
    fieldValidationMessages.requiredSelectPhrase({
      phrase: getTermSentenceForm(REQUIREMENT_CONDITION_TYPE_TERM, 1),
    }),
  )
}

/** Tier-1 required single-select message for the ability score field. */
export function requirementAbilityRequiredSelectMessage(): string {
  return formatFieldMessage(
    fieldValidationMessages.requiredSelectPhrase({
      phrase: 'ability',
    }),
  )
}
