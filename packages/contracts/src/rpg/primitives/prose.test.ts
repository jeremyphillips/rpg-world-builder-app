import { describe, expect, it } from 'vitest'

import { formatCardinalWord, formatOrdinal, joinNaturalList } from './prose'

describe('joinNaturalList', () => {
  it('returns an empty string for no items', () => {
    expect(joinNaturalList([])).toBe('')
  })

  it('returns the sole item unchanged', () => {
    expect(joinNaturalList(['Leather Armor'])).toBe('Leather Armor')
  })

  it('joins two items with and', () => {
    expect(joinNaturalList(['Dagger', 'Spellbook'])).toBe('Dagger and Spellbook')
  })

  it('joins three or more items with an Oxford comma', () => {
    expect(joinNaturalList(['Dagger', 'Robe', 'Spellbook'])).toBe('Dagger, Robe, and Spellbook')
  })

  it('joins with or when requested', () => {
    expect(joinNaturalList(['Claw', 'Tail'], { conjunction: 'or' })).toBe('Claw or Tail')
    expect(joinNaturalList(['Bite', 'Claw', 'Tail'], { conjunction: 'or' })).toBe(
      'Bite, Claw, or Tail',
    )
  })
})

describe('formatOrdinal', () => {
  it('formats ordinals including 11th–13th exceptions', () => {
    expect(formatOrdinal(1)).toBe('1st')
    expect(formatOrdinal(2)).toBe('2nd')
    expect(formatOrdinal(3)).toBe('3rd')
    expect(formatOrdinal(4)).toBe('4th')
    expect(formatOrdinal(11)).toBe('11th')
    expect(formatOrdinal(12)).toBe('12th')
    expect(formatOrdinal(13)).toBe('13th')
    expect(formatOrdinal(21)).toBe('21st')
    expect(formatOrdinal(22)).toBe('22nd')
    expect(formatOrdinal(23)).toBe('23rd')
  })
})

describe('formatCardinalWord', () => {
  it('renders 0–10 as English words', () => {
    expect(formatCardinalWord(0)).toBe('zero')
    expect(formatCardinalWord(1)).toBe('one')
    expect(formatCardinalWord(2)).toBe('two')
    expect(formatCardinalWord(10)).toBe('ten')
  })

  it('falls back to decimal digits above ten', () => {
    expect(formatCardinalWord(11)).toBe('11')
    expect(formatCardinalWord(99)).toBe('99')
  })
})
