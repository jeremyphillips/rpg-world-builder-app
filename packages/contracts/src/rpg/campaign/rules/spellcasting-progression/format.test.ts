import { describe, expect, it } from 'vitest'

import { formatSpellLevel } from '../../../content/spell/levels'

import { formatSpellSlotLevelLabel } from './format'

describe('formatSpellSlotLevelLabel', () => {
  it('returns an em dash for non-positive slot levels', () => {
    expect(formatSpellSlotLevelLabel(0)).toBe('—')
    expect(formatSpellSlotLevelLabel(-1)).toBe('—')
  })

  it('delegates positive slot levels to formatSpellLevel', () => {
    expect(formatSpellSlotLevelLabel(1)).toBe(formatSpellLevel(1))
    expect(formatSpellSlotLevelLabel(3)).toBe(formatSpellLevel(3))
    expect(formatSpellSlotLevelLabel(11)).toBe(formatSpellLevel(11))
  })
})
