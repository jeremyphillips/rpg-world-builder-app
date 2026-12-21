import { describe, expect, it } from 'vitest'

import {
  requirementAbilityRequiredSelectMessage,
  requirementConditionTypeLabel,
  requirementConditionTypeRequiredSelectMessage,
} from './requirement-editor-field-terms'

describe('requirement-editor-field-terms', () => {
  it('derives the field label and required select message from the vocab term', () => {
    expect(requirementConditionTypeLabel).toBe('Condition type')
    expect(requirementConditionTypeRequiredSelectMessage()).toBe('Choose condition type.')
    expect(requirementAbilityRequiredSelectMessage()).toBe('Choose ability.')
  })
})
