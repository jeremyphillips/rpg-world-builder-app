import { describe, expect, it } from 'vitest'

import type {
  EquipmentEffectTotals,
  EquipmentInstance,
  MagicPropertyDefinition,
  ResolvedEquipmentMagicProperties,
} from '@rpg/contracts'

import {
  equipmentOnHitEffectSummarySegments,
  filterPresetMagicPropertiesForBrowse,
  overlappingMechanicalModifierTargets,
  presetPropertyBrowseChoice,
  shouldShowEquipmentEffectsSummary,
} from './equipment-instance-editor.lib'

const emptyTotals: EquipmentEffectTotals = {
  attack_roll: 0,
  damage_roll: 0,
  armor_class: 0,
}

const enhancement = {
  id: 'plus-one',
  name: 'Weapon +1',
  description: 'A +1 enhancement.',
  category: 'enhancement',
  appliesTo: ['weapon'],
  effects: [{ target: 'attack_roll', bonus: 1 }],
} satisfies MagicPropertyDefinition

const onHitProperty = {
  id: 'on-hit-effects',
  name: 'On-hit effects',
  description: 'Apply additional effects on a hit.',
  category: 'special',
  appliesTo: ['weapon'],
  effects: [],
  configuration: { kind: 'on-hit' },
} satisfies MagicPropertyDefinition

const provider = (id: string) => {
  if (id === enhancement.id) return enhancement
  if (id === onHitProperty.id) return onHitProperty
  if (id === 'returning') {
    return {
      ...onHitProperty,
      id: 'returning',
      name: 'Returning',
    }
  }
  return undefined
}

function magicWithEnhancement(): ResolvedEquipmentMagicProperties {
  return {
    resolved: [
      {
        entry: { kind: 'preset', propertyId: enhancement.id },
        definition: enhancement,
      },
    ],
    custom: [],
    unresolved: [],
    inapplicable: [],
  }
}

describe('overlappingMechanicalModifierTargets', () => {
  it('lists an enhancement target even when that target has no manual adjustment', () => {
    const draft: EquipmentInstance = {
      equipmentId: 'longsword',
      adjustments: [{ effectId: 'manual', target: 'damage_roll', bonus: 9 }],
    }
    const magic: ResolvedEquipmentMagicProperties = {
      resolved: [
        {
          entry: { kind: 'preset', propertyId: 'plus-three' },
          definition: {
            id: 'plus-three',
            name: 'Weapon +3',
            description: '',
            category: 'enhancement',
            appliesTo: ['weapon'],
            effects: [
              { target: 'attack_roll', bonus: 3 },
              { target: 'damage_roll', bonus: 3 },
            ],
          },
        },
      ],
      custom: [],
      unresolved: [],
      inapplicable: [],
    }

    expect(
      overlappingMechanicalModifierTargets({
        draft,
        magic,
        totals: { attack_roll: 3, damage_roll: 12, armor_class: 0 },
      }),
    ).toEqual(['damage_roll', 'attack_roll'])
  })

  it('lists targets that combine an enhancement and a manual adjustment', () => {
    const draft: EquipmentInstance = {
      equipmentId: 'longsword',
      adjustments: [{ effectId: 'manual', target: 'attack_roll', bonus: 1 }],
    }

    expect(
      overlappingMechanicalModifierTargets({
        draft,
        magic: magicWithEnhancement(),
        totals: { ...emptyTotals, attack_roll: 2 },
      }),
    ).toEqual(['attack_roll'])
  })

  it('keeps a target when enhancement and adjustment cancel', () => {
    const draft: EquipmentInstance = {
      equipmentId: 'longsword',
      adjustments: [{ effectId: 'manual', target: 'attack_roll', bonus: -1 }],
    }

    expect(
      overlappingMechanicalModifierTargets({
        draft,
        magic: magicWithEnhancement(),
        totals: emptyTotals,
      }),
    ).toEqual(['attack_roll'])
  })
})

describe('filterPresetMagicPropertiesForBrowse', () => {
  const presets = [
    enhancement,
    {
      ...enhancement,
      id: 'returning',
      name: 'Returning',
      category: 'special',
      effects: [],
    },
  ] satisfies MagicPropertyDefinition[]

  it('filters by name and enhancement category', () => {
    expect(
      filterPresetMagicPropertiesForBrowse(presets, { query: 'ret', category: 'all' }).map(
        (row) => row.id,
      ),
    ).toEqual(['returning'])
    expect(
      filterPresetMagicPropertiesForBrowse(presets, { query: '', category: 'enhancement' }).map(
        (row) => row.id,
      ),
    ).toEqual(['plus-one'])
  })
})

describe('presetPropertyBrowseChoice', () => {
  const draft: EquipmentInstance = {
    equipmentId: 'longsword',
    magicProperties: [{ kind: 'preset', propertyId: 'plus-one' }],
  }

  it('marks the current preset added and lets special presets add beside enhancement', () => {
    expect(presetPropertyBrowseChoice(draft, 'plus-one', enhancement, provider)).toEqual({
      action: 'added',
      replacePropertyId: 'plus-one',
    })
    expect(presetPropertyBrowseChoice(draft, 'returning', provider('returning'), provider)).toEqual(
      {
        action: 'add',
      },
    )
  })

  it('offers add when the item has no preset', () => {
    expect(
      presetPropertyBrowseChoice({ equipmentId: 'longsword' }, 'plus-one', enhancement, provider),
    ).toEqual({
      action: 'add',
    })
  })

  it('adds on-hit beside an existing enhancement', () => {
    expect(presetPropertyBrowseChoice(draft, onHitProperty.id, onHitProperty, provider)).toEqual({
      action: 'add',
    })
  })
})

describe('equipmentOnHitEffectSummarySegments', () => {
  it('formats resolved instance on-hit rows for the effects summary', () => {
    const magic: ResolvedEquipmentMagicProperties = {
      resolved: [
        {
          entry: {
            kind: 'preset',
            propertyId: onHitProperty.id,
            onHit: {
              effects: [
                { kind: 'damage', roll: { dice: { count: 1, faces: 6 } }, damageType: 'fire' },
                { kind: 'condition', conditionId: 'poisoned' },
              ],
            },
          },
          definition: onHitProperty,
        },
      ],
      custom: [],
      unresolved: [],
      inapplicable: [],
    }

    expect(equipmentOnHitEffectSummarySegments(magic)).toEqual(['1d6 (Fire)', 'Poisoned condition'])
    expect(
      shouldShowEquipmentEffectsSummary({
        draft: { equipmentId: 'longsword' },
        magic,
        totals: emptyTotals,
      }),
    ).toBe(true)
  })
})
