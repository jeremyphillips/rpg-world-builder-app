import { describe, expect, it } from 'vitest'

import { RESOLUTION_PRIMARY_HEALING_EFFECT_ID } from '../../../lib/resolution/envelope/schema'
import { spellResolutionSchema } from '../schema'
import { BURNING_HANDS_RESOLUTION } from '../fixtures'
import { SPELL_RESOLUTION_CASTER_SAVE_DC_SOURCE } from '../schema'

describe('spell saving throw resolution projections', () => {
  it('runs linkage on spell saving throws at publish', () => {
    const { applicationPattern: _p, progression: _g, ...spellEnvelope } = BURNING_HANDS_RESOLUTION
    if (spellEnvelope.method.kind !== 'saving-throw') throw new Error('fixture must be a save')
    const brokenSpell = {
      ...spellEnvelope,
      effects: spellEnvelope.effects,
      outcomes: [
        {
          result: 'failed-save' as const,
          effects: [{ kind: 'effect-reference' as const, effectId: 'damage', amount: 'half' }],
        },
        {
          result: 'successful-save' as const,
          effects: [{ kind: 'effect-reference' as const, effectId: 'damage', amount: 'half' }],
        },
      ],
    }
    expect(spellResolutionSchema.safeParse(brokenSpell).success).toBe(false)
  })

  it('allows healing on spell saving-throw publish resolutions', () => {
    expect(
      spellResolutionSchema.safeParse({
        selectionMode: 'targets',
        target: {
          count: 1,
          countKind: 'exact',
          kind: 'creature',
          proximity: { kind: 'reach' },
        },
        method: {
          kind: 'saving-throw',
          ability: 'wis',
          dcSource: SPELL_RESOLUTION_CASTER_SAVE_DC_SOURCE,
        },
        effects: [
          {
            id: RESOLUTION_PRIMARY_HEALING_EFFECT_ID,
            kind: 'healing',
            roll: { dice: { count: 2, faces: 8 } },
          },
        ],
        outcomes: [
          {
            result: 'failed-save',
            effects: [
              {
                kind: 'effect-reference',
                effectId: RESOLUTION_PRIMARY_HEALING_EFFECT_ID,
                amount: 'full',
              },
            ],
          },
          {
            result: 'successful-save',
            effects: [
              {
                kind: 'effect-reference',
                effectId: RESOLUTION_PRIMARY_HEALING_EFFECT_ID,
                amount: 'none',
              },
            ],
          },
        ],
      }).success,
    ).toBe(true)
  })
})
