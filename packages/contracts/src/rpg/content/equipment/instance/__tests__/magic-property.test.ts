import { describe, expect, it } from 'vitest'

import {
  equipmentMagicPropertyPresetBrowseChoice,
  magicPropertyDefinitionSchema,
} from '../magic-property'

const onHitConfigurable = {
  id: 'ruleset:weapon-on-hit-effects',
  name: 'On-hit effects',
  description: 'Apply additional damage, conditions, or other effects when this weapon hits.',
  category: 'special' as const,
  appliesTo: ['weapon' as const],
  effects: [],
  configuration: { kind: 'on-hit' as const },
}

const enhancementPlusOne = {
  id: 'ruleset:weapon-enhancement-1',
  name: 'Enhancement +1',
  description: 'test',
  category: 'enhancement' as const,
  appliesTo: ['weapon' as const],
  effects: [{ target: 'attack_roll' as const, bonus: 1 }],
}

describe('magicPropertyDefinitionSchema', () => {
  it('accepts fixed properties with effects and definition-level onHit', () => {
    const result = magicPropertyDefinitionSchema.safeParse({
      ...enhancementPlusOne,
      onHit: { effects: [{ kind: 'note', description: 'extra rider' }] },
    })
    expect(result.success).toBe(true)
  })

  it('accepts configurable on-hit definitions without effects or onHit', () => {
    expect(magicPropertyDefinitionSchema.safeParse(onHitConfigurable).success).toBe(true)
  })

  it('rejects configurable definitions that also carry effects or onHit', () => {
    expect(
      magicPropertyDefinitionSchema.safeParse({
        ...onHitConfigurable,
        effects: [{ target: 'attack_roll', bonus: 1 }],
      }).success,
    ).toBe(false)
    expect(
      magicPropertyDefinitionSchema.safeParse({
        ...onHitConfigurable,
        onHit: { effects: [{ kind: 'note', description: 'not allowed' }] },
      }).success,
    ).toBe(false)
  })
})

describe('equipmentMagicPropertyPresetBrowseChoice', () => {
  const provider = (id: string) => {
    if (id === enhancementPlusOne.id) return enhancementPlusOne
    if (id === onHitConfigurable.id) return onHitConfigurable
    if (id === 'ruleset:returning') {
      return {
        ...onHitConfigurable,
        id: 'ruleset:returning',
        name: 'Returning',
      }
    }
    return undefined
  }

  it('marks the same preset as already added', () => {
    expect(
      equipmentMagicPropertyPresetBrowseChoice({
        magicProperties: [{ kind: 'preset', propertyId: enhancementPlusOne.id }],
        propertyId: enhancementPlusOne.id,
        definition: enhancementPlusOne,
        provider,
      }),
    ).toEqual({ action: 'added', replacePropertyId: enhancementPlusOne.id })
  })

  it('replaces only the existing enhancement when browsing another enhancement', () => {
    expect(
      equipmentMagicPropertyPresetBrowseChoice({
        magicProperties: [{ kind: 'preset', propertyId: enhancementPlusOne.id }],
        propertyId: 'ruleset:weapon-enhancement-2',
        definition: {
          ...enhancementPlusOne,
          id: 'ruleset:weapon-enhancement-2',
          effects: [{ target: 'attack_roll', bonus: 2 }],
        },
        provider,
      }),
    ).toEqual({ action: 'replace', replacePropertyId: enhancementPlusOne.id })
  })

  it('adds a non-enhancement preset beside an existing enhancement', () => {
    expect(
      equipmentMagicPropertyPresetBrowseChoice({
        magicProperties: [{ kind: 'preset', propertyId: enhancementPlusOne.id }],
        propertyId: onHitConfigurable.id,
        definition: onHitConfigurable,
        provider,
      }),
    ).toEqual({ action: 'add' })
  })
})
