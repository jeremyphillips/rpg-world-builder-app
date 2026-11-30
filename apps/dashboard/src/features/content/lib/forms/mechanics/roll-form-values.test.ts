import { describe, expect, it } from 'vitest'

import {
  isCompleteAuthoringRoll,
  joinSignedRollFlat,
  normalizeRollFormValue,
  persistAuthoringRollDraft,
  rollToFormShape,
  splitSignedRollFlat,
  type RollFormShape,
} from './roll-form-values'

describe('splitSignedRollFlat', () => {
  it('splits positive and negative flats', () => {
    expect(splitSignedRollFlat(4)).toEqual({ flatOperator: '+', flatAmount: 4 })
    expect(splitSignedRollFlat(-1)).toEqual({ flatOperator: '-', flatAmount: 1 })
    expect(splitSignedRollFlat(undefined)).toEqual({ flatOperator: '+' })
  })
})

describe('joinSignedRollFlat', () => {
  it('joins operator and unsigned amount', () => {
    expect(joinSignedRollFlat('+', 4)).toBe(4)
    expect(joinSignedRollFlat('-', 1)).toBe(-1)
    expect(joinSignedRollFlat('+', 0)).toBeUndefined()
    expect(joinSignedRollFlat('+', undefined)).toBeUndefined()
  })
})

describe('persistAuthoringRollDraft', () => {
  it('keeps partial and complete rolls and optional empty override shells', () => {
    expect(persistAuthoringRollDraft({ dice: { count: 2 } })).toEqual({ dice: { count: 2 } })
    expect(persistAuthoringRollDraft({ flatOperator: '+', flatAmount: 1 })).toEqual({ flat: 1 })
    expect(persistAuthoringRollDraft({}, { keepEmptyObject: true })).toEqual({})
    expect(persistAuthoringRollDraft({})).toBeUndefined()
  })
})

describe('isCompleteAuthoringRoll', () => {
  it('distinguishes complete rolls from partial and empty authoring', () => {
    expect(isCompleteAuthoringRoll({ dice: { count: 1, faces: 6 } })).toBe(true)
    expect(isCompleteAuthoringRoll({ dice: { count: 1 } })).toBe(false)
    expect(isCompleteAuthoringRoll({})).toBe(false)
  })
})

describe('normalizeRollFormValue', () => {
  it('normalizes dice-only, flat-only, and dice+flat rolls', () => {
    expect(normalizeRollFormValue({ dice: { count: 1, faces: 8 } })).toEqual({
      dice: { count: 1, faces: 8 },
    })
    expect(normalizeRollFormValue({ flatOperator: '+', flatAmount: 1 })).toEqual({ flat: 1 })
    expect(
      normalizeRollFormValue({
        dice: { count: 1, faces: 4 },
        flatOperator: '+',
        flatAmount: 1,
      }),
    ).toEqual({
      dice: { count: 1, faces: 4 },
      flat: 1,
    })
    expect(
      normalizeRollFormValue({
        dice: { count: 2, faces: 4 },
        flatOperator: '+',
        flatAmount: 4,
      }),
    ).toEqual({
      dice: { count: 2, faces: 4 },
      flat: 4,
    })
    expect(
      normalizeRollFormValue({
        dice: { count: 1, faces: 6 },
        flatOperator: '-',
        flatAmount: 1,
      }),
    ).toEqual({
      dice: { count: 1, faces: 6 },
      flat: -1,
    })
  })

  it('keeps partial dice when faces are invalid', () => {
    expect(
      normalizeRollFormValue({
        dice: { count: 1, faces: 7 },
      } as unknown as RollFormShape),
    ).toEqual({
      dice: { count: 1 },
    })
  })

  it('keeps incomplete flat atoms instead of collapsing to dice-only', () => {
    expect(
      normalizeRollFormValue({
        dice: { count: 1, faces: 6 },
        flatOperator: '+',
      }),
    ).toEqual({
      dice: { count: 1, faces: 6 },
      flatOperator: '+',
    })
    expect(
      normalizeRollFormValue({
        dice: { count: 1, faces: 6 },
        flatOperator: '+',
        flatAmount: 0,
      }),
    ).toEqual({
      dice: { count: 1, faces: 6 },
      flatOperator: '+',
      flatAmount: 0,
    })
  })
})

describe('rollToFormShape', () => {
  it('round-trips through normalizeRollFormValue', () => {
    const roll = { dice: { count: 2, faces: 6 as const }, flat: 4 }
    expect(normalizeRollFormValue(rollToFormShape(roll))).toEqual(roll)
    expect(rollToFormShape({ dice: { count: 1, faces: 8 as const } })).toEqual({
      dice: { count: 1, faces: 8 },
    })
    expect(rollToFormShape({ flat: -2 })).toEqual({
      flatOperator: '-',
      flatAmount: 2,
    })
  })
})
