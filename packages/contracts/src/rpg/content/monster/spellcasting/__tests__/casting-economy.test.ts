import { describe, expect, it } from 'vitest'

import type { SpellCastingTime } from '../../../../vocab/spell/casting-time'
import { ACTION_ECONOMY_IDS } from '../../../../vocab/action-economy'
import { CASTING_TIME_UNITS } from '../../../../vocab/spell/casting-time'
import {
  isSpellCastingTimeCompatibleWithEconomy,
  MONSTER_SECTION_INVOCATION_ECONOMY,
} from '../casting-economy'
import { MONSTER_ACTION_SECTIONS } from '../../sections/action-sections'

function castingTime(unit: SpellCastingTime['normal']['unit']): SpellCastingTime {
  return {
    normal: {
      value: 1,
      unit,
      ...(unit === 'reaction' ? { trigger: { text: 'when struck' } } : {}),
    },
    canBeCastAsRitual: false,
  }
}

const EXPECTED: Record<string, readonly string[]> = {
  action: ['action', 'minute', 'hour'],
  'bonus-action': ['bonus-action'],
  reaction: ['reaction'],
}

describe('isSpellCastingTimeCompatibleWithEconomy', () => {
  it('accepts only the invoking economy matrix', () => {
    for (const economy of ACTION_ECONOMY_IDS) {
      for (const unit of CASTING_TIME_UNITS) {
        expect(isSpellCastingTimeCompatibleWithEconomy(castingTime(unit), economy)).toBe(
          EXPECTED[economy]?.includes(unit),
        )
      }
    }
  })

  it('rejects undefined or unknown economies', () => {
    for (const unit of CASTING_TIME_UNITS) {
      expect(isSpellCastingTimeCompatibleWithEconomy(castingTime(unit), undefined)).toBe(false)
    }
    expect(
      isSpellCastingTimeCompatibleWithEconomy(castingTime('reaction'), 'not-an-economy' as never),
    ).toBe(false)
  })

  it.each(MONSTER_ACTION_SECTIONS)('invocation policy for section %s', (section) => {
    const economy = MONSTER_SECTION_INVOCATION_ECONOMY[section]
    for (const unit of CASTING_TIME_UNITS) {
      expect(isSpellCastingTimeCompatibleWithEconomy(castingTime(unit), economy)).toBe(
        EXPECTED[economy]?.includes(unit),
      )
    }
  })
})
