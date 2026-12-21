import { describe, expect, it } from 'vitest'

import { numberInputStepperVariants } from '../number-input.variants'

describe('numberInputStepperVariants', () => {
  it('uses the shared stepper column width except at lg', () => {
    expect(numberInputStepperVariants({ size: 'sm' })).toBe('ui-number-input__steppers')
    expect(numberInputStepperVariants({ size: 'md' })).toBe('ui-number-input__steppers')
    expect(numberInputStepperVariants({ size: 'lg' })).toBe(
      'ui-number-input__steppers ui-number-input__steppers--lg',
    )
    expect(numberInputStepperVariants({ size: 'sm' })).not.toContain(
      'ui-number-input__steppers--sm',
    )
  })
})
