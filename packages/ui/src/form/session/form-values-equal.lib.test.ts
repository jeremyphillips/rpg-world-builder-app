import { describe, expect, it } from 'vitest'

import { areFormValuesEqual } from './form-values-equal.lib'

describe('areFormValuesEqual', () => {
  it('treats missing keys and undefined as equal', () => {
    expect(areFormValuesEqual({}, { a: undefined })).toBe(true)
    expect(areFormValuesEqual({ a: undefined }, {})).toBe(true)
  })

  it('does not collapse false, empty string, zero, null, or empty arrays', () => {
    expect(areFormValuesEqual(false, undefined)).toBe(false)
    expect(areFormValuesEqual('', undefined)).toBe(false)
    expect(areFormValuesEqual(0, undefined)).toBe(false)
    expect(areFormValuesEqual(null, undefined)).toBe(false)
    expect(areFormValuesEqual([], undefined)).toBe(false)
    expect(areFormValuesEqual([], null)).toBe(false)
  })

  it('compares array order and length', () => {
    expect(areFormValuesEqual([1, 2], [2, 1])).toBe(false)
    expect(areFormValuesEqual([1], [1, 2])).toBe(false)
    expect(areFormValuesEqual([1, 2], [1, 2])).toBe(true)
  })

  it('handles NaN and dates', () => {
    expect(areFormValuesEqual(Number.NaN, Number.NaN)).toBe(true)
    const left = new Date('2020-01-01T00:00:00.000Z')
    const right = new Date('2020-01-01T00:00:00.000Z')
    expect(areFormValuesEqual(left, right)).toBe(true)
    expect(areFormValuesEqual(left, new Date('2020-01-02T00:00:00.000Z'))).toBe(false)
  })

  it('counts extra keys with real values as unequal', () => {
    expect(areFormValuesEqual({ a: 1 }, { a: 1, b: 2 })).toBe(false)
    expect(areFormValuesEqual({ a: 1, b: undefined }, { a: 1 })).toBe(true)
  })
})
