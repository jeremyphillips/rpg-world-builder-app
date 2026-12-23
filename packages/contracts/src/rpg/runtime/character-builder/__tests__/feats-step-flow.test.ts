import { describe, expect, it } from 'vitest'

import { CHARACTER_BUILDER_STEP_IDS } from '../../../character-builder/step-ids'
import { BUILDER_STEPS, CHOICE_TYPE_STEP } from '../steps'

describe('feats step flow registry', () => {
  it('inserts feats between abilities and proficiencies in the step registry', () => {
    const abilityIndex = CHARACTER_BUILDER_STEP_IDS.indexOf('abilities')
    const proficienciesIndex = CHARACTER_BUILDER_STEP_IDS.indexOf('proficiencies')
    expect(CHARACTER_BUILDER_STEP_IDS[abilityIndex + 1]).toBe('feats')
    expect(proficienciesIndex).toBe(abilityIndex + 2)
    expect(CHOICE_TYPE_STEP.feat).toBe('feats')
    expect(BUILDER_STEPS.map((step) => step.id).indexOf('feats')).toBeGreaterThan(
      BUILDER_STEPS.map((step) => step.id).indexOf('abilities'),
    )
  })
})
