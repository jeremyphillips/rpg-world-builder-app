import { describe, expect, it } from 'vitest'

import type { MagicPropertyDefinition } from '../magic-property'
import type { ResolvedEquipmentMagicProperties } from '../resolve-equipment-magic-properties'
import {
  resolveEquipmentMagicPropertyOnHitEffects,
  resolveMagicPropertyPresetOnHitEffects,
} from '../resolve-equipment-magic-property-on-hit-effects'

const fixedFire: MagicPropertyDefinition = {
  id: 'ruleset:extra-fire',
  name: 'Extra fire',
  description: 'Extra fire on hit.',
  category: 'special',
  appliesTo: ['weapon'],
  effects: [],
  onHit: {
    effects: [{ kind: 'damage', roll: { dice: { count: 1, faces: 6 } }, damageType: 'fire' }],
  },
}

const configurable: MagicPropertyDefinition = {
  id: 'ruleset:weapon-on-hit-effects',
  name: 'On-hit effects',
  description: 'Apply additional effects on a hit.',
  category: 'special',
  appliesTo: ['weapon'],
  effects: [],
  configuration: { kind: 'on-hit' },
}

function magic(
  resolved: ResolvedEquipmentMagicProperties['resolved'],
): ResolvedEquipmentMagicProperties {
  return { resolved, custom: [], unresolved: [], inapplicable: [] }
}

describe('resolveEquipmentMagicPropertyOnHitEffects', () => {
  it('reads fixed definition onHit and configurable entry onHit in order', () => {
    const effects = resolveEquipmentMagicPropertyOnHitEffects(
      magic([
        {
          entry: { kind: 'preset', propertyId: fixedFire.id },
          definition: fixedFire,
        },
        {
          entry: {
            kind: 'preset',
            propertyId: configurable.id,
            onHit: {
              effects: [
                { kind: 'condition', conditionId: 'poisoned' },
                { kind: 'note', description: 'The wound festers.' },
              ],
            },
          },
          definition: configurable,
        },
        {
          entry: { kind: 'preset', propertyId: fixedFire.id },
          definition: fixedFire,
        },
      ]),
    )

    expect(effects.map((row) => row.propertyId)).toEqual([
      fixedFire.id,
      configurable.id,
      configurable.id,
      fixedFire.id,
    ])
    expect(effects.map((row) => row.effect.kind)).toEqual(['damage', 'condition', 'note', 'damage'])
    expect(effects[0]?.effect).toMatchObject({ damageType: 'fire' })
    expect(effects[1]?.effect).toMatchObject({ conditionId: 'poisoned' })
  })

  it('omits incomplete rows and ignores presets without resolved on-hit', () => {
    const preset = {
      entry: {
        kind: 'preset' as const,
        propertyId: configurable.id,
        onHit: {
          effects: [
            { kind: 'damage' as const, roll: { dice: { count: 1, faces: 4 as const } } },
            {
              kind: 'damage' as const,
              roll: { dice: { count: 1, faces: 4 as const } },
              damageType: 'cold',
            },
            { kind: 'condition' as const },
            { kind: 'note' as const, description: '   ' },
          ],
        },
      },
      definition: configurable,
    }

    expect(resolveMagicPropertyPresetOnHitEffects(preset)).toEqual([
      {
        kind: 'damage',
        roll: { dice: { count: 1, faces: 4 } },
        damageType: 'cold',
      },
    ])
  })
})
