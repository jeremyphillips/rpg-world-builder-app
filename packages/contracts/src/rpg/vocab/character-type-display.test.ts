import { describe, expect, it } from 'vitest'

import {
  formatUnknownCharacterTypeLabel,
  getCharacterTypeBulkActionDescriptor,
  getCharacterTypeCollectionLabel,
  getCharacterTypeLabel,
} from './character-type'

describe('getCharacterTypeLabel', () => {
  it('returns PC and NPC labels', () => {
    expect(getCharacterTypeLabel('pc')).toBe('PC')
    expect(getCharacterTypeLabel('npc')).toBe('NPC')
  })
})

describe('getCharacterTypeCollectionLabel', () => {
  it('returns collection labels', () => {
    expect(getCharacterTypeCollectionLabel('pc')).toBe('PCs')
    expect(getCharacterTypeCollectionLabel('npc')).toBe('NPCs')
  })
})

describe('getCharacterTypeBulkActionDescriptor', () => {
  it('returns singular and plural nouns', () => {
    expect(getCharacterTypeBulkActionDescriptor('npc')).toEqual({
      nounSingular: 'NPC',
      nounPlural: 'NPCs',
    })
  })
})

describe('formatUnknownCharacterTypeLabel', () => {
  it('falls back to the raw value for unknown ids', () => {
    expect(formatUnknownCharacterTypeLabel('companion')).toBe('companion')
    expect(formatUnknownCharacterTypeLabel('pc')).toBe('PC')
  })
})
