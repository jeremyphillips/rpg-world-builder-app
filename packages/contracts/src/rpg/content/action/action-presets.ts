import type { EffectResolution } from '../lib/resolution/schema'
import { effectResolutionSchema } from '../lib/resolution/schema'
import { nextResolutionEffectId } from '../lib/resolution/resolution-effect-id-alloc'
import { buildDamageBreathResolution } from './save-breath-initialization'
import type { NaturalAttackVocabularyPresetId } from './natural-attack-preset-damage-types'

export type ActionPresetId = NaturalAttackVocabularyPresetId | 'constrict' | 'multiattack'

const CONSTRICT_EFFECT_ID = nextResolutionEffectId([], () => 'a91e4c33-0d58-4f6b-b2e1-7c4d8a0e5f16')

export const BREATH_WEAPON_RESOLUTION = buildDamageBreathResolution('fire')

export const CONSTRICT_RESOLUTION: EffectResolution = effectResolutionSchema.parse({
  selectionMode: 'targets',
  target: {
    count: 1,
    kind: 'creature',
    proximity: { kind: 'reach', distance: { value: 5, unit: 'ft' } },
  },
  method: { kind: 'saving-throw', ability: 'str' },
  effects: [
    {
      id: CONSTRICT_EFFECT_ID,
      kind: 'damage',
      roll: { dice: { count: 1, faces: 6 } },
      damageType: 'bludgeoning',
    },
  ],
  outcomes: [
    {
      result: 'failed-save',
      effects: [
        { kind: 'effect-reference', effectId: CONSTRICT_EFFECT_ID, amount: 'full' },
        {
          kind: 'note',
          description: 'The target is Grappled (escape DC equals the save DC).',
        },
      ],
    },
    {
      result: 'successful-save',
      effects: [{ kind: 'effect-reference', effectId: CONSTRICT_EFFECT_ID, amount: 'none' }],
    },
  ],
})
