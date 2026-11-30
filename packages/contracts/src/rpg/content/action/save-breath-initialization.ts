import type { EffectResolution, ResolutionEffectId } from '../lib/resolution/schema'
import { effectResolutionSchema } from '../lib/resolution/schema'
import { nextResolutionEffectId } from '../lib/resolution/resolution-effect-id-alloc'

export const DAMAGE_BREATH_DAMAGE_TYPES = ['fire', 'lightning'] as const

export type DamageBreathDamageType = (typeof DAMAGE_BREATH_DAMAGE_TYPES)[number]

const DAMAGE_BREATH_EFFECT_ID_BY_TYPE: Record<DamageBreathDamageType, () => ResolutionEffectId> = {
  fire: () => nextResolutionEffectId([], () => '6f1c0a2e-4b7d-4e1a-9c3f-8a2d5e7b1c04'),
  lightning: () => nextResolutionEffectId([], () => 'c4e8b2a1-9f3d-4e6c-8b1a-2d5f7e9c3b08'),
}

const DEFAULT_BREATH_DAMAGE_ROLL = { dice: { count: 1, faces: 6 } } as const

/** Standard 15-ft cone Dex save with full damage on failure and half on success. */
export function buildDamageBreathResolution(
  damageType: DamageBreathDamageType,
  effectId?: ResolutionEffectId,
): EffectResolution {
  const id = effectId ?? DAMAGE_BREATH_EFFECT_ID_BY_TYPE[damageType]()
  return effectResolutionSchema.parse({
    selectionMode: 'self',
    areaOfEffect: { shape: 'cone', length: { value: 15, unit: 'ft' } },
    method: { kind: 'saving-throw', ability: 'dex' },
    effects: [
      {
        id,
        kind: 'damage',
        roll: DEFAULT_BREATH_DAMAGE_ROLL,
        damageType,
      },
    ],
    outcomes: [
      {
        result: 'failed-save',
        effects: [{ kind: 'effect-reference', effectId: id, amount: 'full' }],
      },
      {
        result: 'successful-save',
        effects: [{ kind: 'effect-reference', effectId: id, amount: 'half' }],
      },
    ],
  })
}
