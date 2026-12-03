import { describe, expect, it } from 'vitest'

import { formatDamageReferenceRowSummary } from './damage-reference-row-summary'

const library = [
  {
    id: 'dmg-1',
    kind: 'damage',
    roll: { dice: { count: 1, faces: 6 } },
    damageType: 'fire',
  },
]

describe('formatDamageReferenceRowSummary', () => {
  it('joins full amount with roll and damage type', () => {
    expect(formatDamageReferenceRowSummary('full', 'dmg-1', library)).toBe('Full damage · 1d6 Fire')
  })

  it('joins half amount with roll and damage type', () => {
    expect(formatDamageReferenceRowSummary('half', 'dmg-1', library)).toBe('Half damage · 1d6 Fire')
  })

  it('returns empty summary for none amount', () => {
    expect(formatDamageReferenceRowSummary('none', 'dmg-1', library)).toBe('')
  })

  it('defaults missing amount to full', () => {
    expect(formatDamageReferenceRowSummary(undefined, 'dmg-1', library)).toBe(
      'Full damage · 1d6 Fire',
    )
  })
})
