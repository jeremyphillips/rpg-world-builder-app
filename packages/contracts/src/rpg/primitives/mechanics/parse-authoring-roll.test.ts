import { describe, expect, it } from 'vitest'

import { parseAuthoringRoll, type AuthoringRollInput } from './parse-authoring-roll'

describe('parseAuthoringRoll', () => {
  it('returns empty when no atoms are started', () => {
    expect(parseAuthoringRoll(undefined)).toEqual({ outcome: 'empty' })
    expect(parseAuthoringRoll(null)).toEqual({ outcome: 'empty' })
    expect(parseAuthoringRoll({})).toEqual({ outcome: 'empty' })
    expect(parseAuthoringRoll({ dice: {} })).toEqual({ outcome: 'empty' })
  })

  it('returns malformed for non roll-like values', () => {
    expect(parseAuthoringRoll('2d6')).toEqual({ outcome: 'malformed' })
    expect(parseAuthoringRoll(4)).toEqual({ outcome: 'malformed' })
    expect(parseAuthoringRoll({ dice: '1d6' })).toEqual({ outcome: 'malformed' })
    expect(parseAuthoringRoll({ dice: { count: 0, faces: 6 } })).toEqual({ outcome: 'malformed' })
  })

  it('keeps partial dice with a complete domain flat', () => {
    expect(parseAuthoringRoll({ dice: { count: 1 }, flat: 3 })).toEqual({
      outcome: 'partial',
      value: { dice: { count: 1 }, flat: 3 },
    })
  })

  it('keeps partial authoring flat atoms when dice are complete', () => {
    expect(parseAuthoringRoll({ dice: { count: 2, faces: 6 }, flatOperator: '+' })).toEqual({
      outcome: 'partial',
      value: { dice: { count: 2, faces: 6 }, flatOperator: '+' },
    })
  })

  it('returns complete dice-only, flat-only, and combined rolls', () => {
    expect(parseAuthoringRoll({ dice: { count: 1, faces: 8 } })).toEqual({
      outcome: 'complete',
      value: { dice: { count: 1, faces: 8 } },
    })
    expect(parseAuthoringRoll({ flatOperator: '+', flatAmount: 2 })).toEqual({
      outcome: 'complete',
      value: { flat: 2 },
    })
    expect(
      parseAuthoringRoll({
        dice: { count: 2, faces: 4 },
        flatOperator: '+',
        flatAmount: 4,
      }),
    ).toEqual({
      outcome: 'complete',
      value: { dice: { count: 2, faces: 4 }, flat: 4 },
    })
  })

  it('passes domain rolls through unchanged', () => {
    const domain: AuthoringRollInput = { dice: { count: 1, faces: 6 }, flat: -1 }
    const result = parseAuthoringRoll(domain)
    expect(result).toEqual({
      outcome: 'complete',
      value: domain,
    })
    expect(result.outcome === 'complete' ? result.value : undefined).toBe(domain)
  })

  it('keeps incomplete dice without dropping other atoms', () => {
    expect(parseAuthoringRoll({ dice: { count: 2 } })).toEqual({
      outcome: 'partial',
      value: { dice: { count: 2 } },
    })
    expect(parseAuthoringRoll({ flat: 1 })).toEqual({
      outcome: 'complete',
      value: { flat: 1 },
    })
  })
})
