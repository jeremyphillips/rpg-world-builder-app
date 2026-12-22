import { defineMessage } from '../../validation/define-message'

// ---------------------------------------------------------------------------
// Ability score validation messages (tier 2).
// Compact range copy for narrow score fields.
// ---------------------------------------------------------------------------

export const abilityValidationMessages = {
  scoreOutOfRange: defineMessage<{ min: number; max: number }>(
    'validation.ability.scoreOutOfRange',
    ({ min, max }) => `Must be ${min}–${max}.`,
  ),
}
