import { describe, expect, it } from 'vitest'

import { defaultCreatureTraitPresetConfig } from '../../creature/default-creature-trait-preset-config'
import {
  effectResolutionSchema,
  RESOLUTION_PRIMARY_HEALING_EFFECT_ID,
  savingThrowResolutionDraftSchema,
  savingThrowResolutionSchema,
  spellResolutionSchema,
} from './schema'
import { BURNING_HANDS_RESOLUTION } from '../../spell/resolution/fixtures'
import { SPELL_RESOLUTION_CASTER_SAVE_DC_SOURCE } from '../../spell/resolution/schema'

describe('saving throw resolution projections', () => {
  it('parses death-burst acquisition defaults on the draft projection', () => {
    const defaults = defaultCreatureTraitPresetConfig('death-burst')
    expect(savingThrowResolutionDraftSchema.safeParse(defaults?.save).success).toBe(true)
  })

  it('rejects the same shape on publish', () => {
    const defaults = defaultCreatureTraitPresetConfig('death-burst')
    expect(savingThrowResolutionSchema.safeParse(defaults?.save).success).toBe(false)
  })

  it('runs linkage on generic effect and spell saving throws at publish', () => {
    const areaSave = {
      selectionMode: 'self' as const,
      areaOfEffect: {
        shape: 'cone' as const,
        length: { value: 15, unit: 'ft' as const },
      },
      method: {
        kind: 'saving-throw' as const,
        ability: 'dex' as const,
        dcSource: { kind: 'fixed' as const, dc: 13 },
      },
      effects: [
        {
          id: 'damage',
          kind: 'damage' as const,
          roll: { dice: { count: 3, faces: 6 } },
          damageType: 'fire',
        },
      ],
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
    expect(effectResolutionSchema.safeParse(areaSave).success).toBe(false)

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

  it('accepts partial dcSource and empty outcomes on draft', () => {
    expect(
      savingThrowResolutionDraftSchema.safeParse({
        method: { kind: 'saving-throw', dcSource: { kind: 'fixed' } },
        outcomes: [],
        effects: [{ id: 'damage', kind: 'damage' }],
      }).success,
    ).toBe(true)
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

  it('rejects non-saving-throw methods and hit outcomes on the draft projection', () => {
    expect(
      savingThrowResolutionDraftSchema.safeParse({
        method: { kind: 'attack', attackType: 'melee' },
        effects: [],
        outcomes: [],
      }).success,
    ).toBe(false)
    expect(
      savingThrowResolutionDraftSchema.safeParse({
        outcomes: [{ result: 'hit', effects: [] }],
        effects: [{ id: 'damage', kind: 'damage' }],
      }).success,
    ).toBe(false)
  })

  it('rejects id-less damage definitions on the draft projection', () => {
    expect(
      savingThrowResolutionDraftSchema.safeParse({
        effects: [{ kind: 'damage', roll: { dice: { count: 1, faces: 6 } } }],
        outcomes: [],
      }).success,
    ).toBe(false)
  })
})
