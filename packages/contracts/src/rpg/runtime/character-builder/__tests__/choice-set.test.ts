import { describe, expect, it } from 'vitest'

import { choiceSetUsesQuotaFillCopy, type ChoiceSet } from '../choice-set'
import { resolveChoiceSetStatus } from '../resolution/choice-set-status'

function choiceSet(overrides: Partial<ChoiceSet> = {}): ChoiceSet {
  return {
    id: 'class:fixture:skills',
    sourceType: 'class',
    sourceId: 'fixture',
    choiceType: 'skillProficiency',
    label: 'Skills',
    min: 2,
    max: 2,
    options: [
      { id: 'a', label: 'A' },
      { id: 'b', label: 'B' },
    ],
    required: true,
    ...overrides,
  }
}

describe('choice set completion', () => {
  it('uses strict quota fill copy by default for required sets', () => {
    expect(choiceSetUsesQuotaFillCopy(choiceSet())).toBe(true)
    expect(choiceSetUsesQuotaFillCopy(choiceSet({ completion: 'optional' }))).toBe(false)
  })

  it('treats strict empty pool as blocking', () => {
    const status = resolveChoiceSetStatus(choiceSet({ options: [], completion: 'strict' }), [])
    expect(status.blocking).toBe(true)
    expect(status.remainingCount).toBe(2)
  })

  it('completes pool_relaxed empty pool with reason', () => {
    const status = resolveChoiceSetStatus(
      choiceSet({ options: [], completion: 'pool_relaxed' }),
      [],
    )
    expect(status.blocking).toBe(false)
    expect(status.relaxedBecause).toBe('empty_pool')
    expect(status.quotaMet).toBe(true)
  })

  it('lists stale ids separately and blocks progress', () => {
    const status = resolveChoiceSetStatus(choiceSet({ completion: 'strict' }), ['a', 'stale'])
    expect(status.staleIds).toEqual(['stale'])
    expect(status.validSelectedIds).toEqual(['a'])
    expect(status.blocking).toBe(true)
    expect(status.remainingCount).toBe(1)
  })
})
