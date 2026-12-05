import { describe, expect, it } from 'vitest'

import { choiceSetUsesQuotaFillCopy, type ChoiceSet } from '../choice-set'
import {
  areRequiredChoiceSetsBlocking,
  choiceSetRemainingSelectionCapacity,
  resolveChoiceSetStatus,
  resolveChoiceSetStatuses,
  sumRequiredChoiceSetRemainingCountsForType,
} from '../resolution/choice-set-status'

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

  it('aggregates required quota remaining and blocking by choice type', () => {
    const skill = choiceSet({ id: 'class:fixture:skills', choiceType: 'skillProficiency' })
    const language = choiceSet({
      id: 'ruleset:fixture:languages',
      choiceType: 'language',
      min: 1,
      max: 2,
      options: [{ id: 'common', label: 'Common' }],
    })
    const sets = [skill, language]
    const selections = { [skill.id]: ['a'], [language.id]: [] }
    const statuses = resolveChoiceSetStatuses(sets, selections)

    expect(sumRequiredChoiceSetRemainingCountsForType(sets, statuses, 'skillProficiency')).toBe(1)
    expect(sumRequiredChoiceSetRemainingCountsForType(sets, statuses, 'language')).toBe(1)
    expect(
      areRequiredChoiceSetsBlocking(
        sets,
        statuses,
        (entry) => entry.choiceType === 'skillProficiency',
      ),
    ).toBe(true)
  })

  it('separates quota remaining from optional selection capacity when min < max', () => {
    const relaxed = choiceSet({
      min: 1,
      max: 3,
      completion: 'pool_relaxed',
      options: [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
      ],
    })
    const status = resolveChoiceSetStatus(relaxed, ['a'])
    expect(status.remainingCount).toBe(0)
    expect(status.quotaMet).toBe(true)
    expect(choiceSetRemainingSelectionCapacity(relaxed, status)).toBe(2)
  })

  it('treats duplicate selections as blocking without inflating remaining quota', () => {
    const status = resolveChoiceSetStatus(choiceSet({ completion: 'strict' }), ['a', 'a'])
    expect(status.duplicateIds).toEqual(['a'])
    expect(status.blocking).toBe(true)
    expect(status.remainingCount).toBe(1)
  })
})
