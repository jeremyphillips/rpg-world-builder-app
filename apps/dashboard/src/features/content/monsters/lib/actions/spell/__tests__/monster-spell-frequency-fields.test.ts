import { describe, expect, it } from 'vitest'

import { monsterSpellFrequencyGroupItems } from '../monster-spell-frequency-fields'

describe('monsterSpellFrequencyGroupItems', () => {
  it('declares a group slot graph with complete and incomplete branches', () => {
    const items = monsterSpellFrequencyGroupItems()
    expect(items).toHaveLength(5)
    expect(items[0]).toMatchObject({
      kind: 'slot',
      composition: 'control',
      name: '_spellFrequencySelect',
      boundNames: ['limitedUse'],
    })
    expect(items[1]).toMatchObject({
      kind: 'slot',
      composition: 'control',
      name: '_spellFrequencyIncompleteLimit',
      boundNames: ['limitedUse'],
    })
    expect(items[2]).toMatchObject({ type: 'number', name: 'limitedUse.minRoll' })
  })
})
