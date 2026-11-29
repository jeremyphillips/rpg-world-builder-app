import { betweenCopy, defineMessage } from '@rpg/contracts'

import { requirementConditionTypeRequiredSelectMessage } from './requirement-editor-field-terms'

/** Prerequisite editor validation messages (tier 3 form overrides). */
export const requirementEditorValidationMessages = {
  requirementRequired: defineMessage(
    'validation.requirementEditor.requirementRequired',
    () => 'Add at least one requirement.',
    () => 'Missing requirement',
  ),
  conditionTypeRequired: defineMessage(
    'validation.requirementEditor.conditionTypeRequired',
    () => requirementConditionTypeRequiredSelectMessage(),
    () => 'Missing condition type',
  ),
  minLevelRequired: defineMessage(
    'validation.requirementEditor.minLevelRequired',
    () => 'Minimum character level is required.',
    () => 'Missing level',
  ),
  abilityMinimumRange: defineMessage<{ min: number; max: number }>(
    'validation.requirementEditor.abilityMinimumRange',
    ({ min, max }) => betweenCopy('Minimum score', min, max),
    () => 'Invalid score',
  ),
}
