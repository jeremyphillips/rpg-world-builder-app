import { describe, expect, it } from 'vitest'

import {
  formatAttackOnHitEffectCompactSegment,
  formatAttackOnHitEffectSummarySegment,
} from './attack-on-hit-format'

describe('attack on-hit compact formatting', () => {
  it('formats damage, condition, and note segments', () => {
    expect(
      formatAttackOnHitEffectCompactSegment({
        kind: 'damage',
        roll: { dice: { count: 1, faces: 6 } },
        damageType: 'fire',
      }),
    ).toBe('1d6 (Fire)')
    expect(
      formatAttackOnHitEffectCompactSegment({
        kind: 'condition',
        conditionId: 'paralyzed',
      }),
    ).toBe('Paralyzed')
    expect(
      formatAttackOnHitEffectCompactSegment({
        kind: 'note',
        description: 'The target cannot regain hit points.',
      }),
    ).toBe('The target cannot regain hit points.')
  })

  it('uses the condition sentence form on summary lines', () => {
    expect(
      formatAttackOnHitEffectSummarySegment({
        kind: 'condition',
        conditionId: 'paralyzed',
      }),
    ).toBe('Paralyzed condition')
    expect(
      formatAttackOnHitEffectSummarySegment({
        kind: 'note',
        description: 'Ongoing hazard.',
      }),
    ).toBe('Ongoing hazard.')
  })
})
