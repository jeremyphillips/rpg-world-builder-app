import type { EffectResolution } from '../lib/resolution/schema'
import {
  RESOLUTION_PRIMARY_DAMAGE_EFFECT_ID,
  effectResolutionSchema,
} from '../lib/resolution/schema'
import type { NaturalAttackVocabularyPresetId } from './natural-attack-preset-damage-types'

export type ActionPresetId = NaturalAttackVocabularyPresetId | 'constrict' | 'multiattack'

export const CONSTRICT_RESOLUTION: EffectResolution = effectResolutionSchema.parse({
  selectionMode: 'targets',
  target: {
    count: 1,
    kind: 'creature',
    proximity: { kind: 'reach', distance: { value: 5, unit: 'ft' } },
  },
  method: {
    kind: 'saving-throw',
    ability: 'str',
    dcSource: {
      kind: 'ability',
      reference: { kind: 'ability', ability: 'str' },
      proficient: true,
    },
  },
  effects: [
    {
      id: RESOLUTION_PRIMARY_DAMAGE_EFFECT_ID,
      kind: 'damage',
      roll: { dice: { count: 1, faces: 6 } },
      damageType: 'bludgeoning',
    },
  ],
  outcomes: [
    {
      result: 'failed-save',
      effects: [
        {
          kind: 'effect-reference',
          effectId: RESOLUTION_PRIMARY_DAMAGE_EFFECT_ID,
          amount: 'full',
        },
        {
          kind: 'note',
          description: 'The target is Grappled (escape DC equals the save DC).',
        },
      ],
    },
    {
      result: 'successful-save',
      effects: [
        {
          kind: 'effect-reference',
          effectId: RESOLUTION_PRIMARY_DAMAGE_EFFECT_ID,
          amount: 'none',
        },
      ],
    },
  ],
})
