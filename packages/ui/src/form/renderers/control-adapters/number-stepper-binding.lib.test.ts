import { describe, expect, it } from 'vitest'

import { resolveNumberStepperBinding } from './number-stepper-binding.lib'

describe('resolveNumberStepperBinding', () => {
  it('returns bound numeric values', () => {
    expect(resolveNumberStepperBinding(3, {})).toEqual({ value: 3, unbound: false })
  })

  it('uses defaultValue when the field is unset', () => {
    expect(resolveNumberStepperBinding(undefined, { defaultValue: 10, min: 0 })).toEqual({
      value: 10,
      unbound: false,
    })
  })

  it('marks steppers without defaults as unbound', () => {
    expect(resolveNumberStepperBinding(undefined, { min: 0 })).toEqual({ value: 0, unbound: true })
  })
})
