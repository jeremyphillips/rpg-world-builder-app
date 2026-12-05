import { describe, expect, it } from 'vitest'

import { defaultCreatureTraitPresetConfig } from '../../../../creature/trait-presets/default-creature-trait-preset-config'
import {
  effectResolutionSchema,
  savingThrowResolutionDraftSchema,
  savingThrowResolutionSchema,
} from '../../envelope/schema'

describe('saving throw resolution projections', () => {
  it('parses death-burst acquisition defaults on the draft projection', () => {
    const defaults = defaultCreatureTraitPresetConfig('death-burst')
    expect(savingThrowResolutionDraftSchema.safeParse(defaults?.resolution).success).toBe(true)
  })

  it('rejects the same shape on publish', () => {
    const defaults = defaultCreatureTraitPresetConfig('death-burst')
    expect(savingThrowResolutionSchema.safeParse(defaults?.resolution).success).toBe(false)
  })

  it('runs linkage on generic effect saving throws at publish', () => {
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
