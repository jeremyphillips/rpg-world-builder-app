import { z } from 'zod'

import { addCustomRefinementIssue } from '../../../lib/add-custom-refinement-issue'
import { overlayOrderedList } from '../../content/lib/system-overlay/overlay-presets'
import { weaponDamageDraftSchema } from '../../content/equipment/weapon-variant'
import { damageTypeIdSchema } from '../../vocab/damage'
import { orderedEffectSchema, orderedEffectsSchema } from './ordered-effect'
import { effectEndSchema } from './effect-end'

/**
 * Additional effects that apply when an attack hits, in authored order.
 * Primary attack damage stays on the attack. Conditions and notes do not
 * change the attack bonus or the damage total.
 */
export const attackOnHitEffectSchema = orderedEffectSchema

const attackOnHitDraftEffectDescriptionSchema = z.string().optional()

const attackOnHitDraftEffectSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('damage'),
    roll: weaponDamageDraftSchema.optional(),
    damageType: damageTypeIdSchema.optional(),
    description: attackOnHitDraftEffectDescriptionSchema,
  }),
  z.object({
    kind: z.literal('condition'),
    conditionId: z.string().optional(),
    end: effectEndSchema.optional(),
    description: attackOnHitDraftEffectDescriptionSchema,
    replacesConditionId: z.string().optional(),
  }),
  z.object({
    kind: z.literal('note'),
    description: attackOnHitDraftEffectDescriptionSchema,
  }),
])

function rejectOnHitConditionReplacement(
  value: { effects?: unknown[] },
  ctx: z.RefinementCtx,
): void {
  if (!value.effects) return
  value.effects.forEach((effect, index) => {
    if (!effect || typeof effect !== 'object') return
    const row = effect as { kind?: string; replacesConditionId?: string }
    if (row.kind !== 'condition') return
    if (!row.replacesConditionId) return
    addCustomRefinementIssue(
      ctx,
      'Condition replacement is not allowed on attack on-hit effects.',
      ['effects', index, 'replacesConditionId'],
    )
  })
}

export const attackOnHitDraftSchema = z
  .object({
    effects: overlayOrderedList(attackOnHitDraftEffectSchema).optional(),
  })
  .superRefine((value, ctx) => {
    rejectOnHitConditionReplacement(value, ctx)
  })

export const attackOnHitSchema = z
  .object({
    effects: orderedEffectsSchema.min(1),
  })
  .superRefine((value, ctx) => {
    rejectOnHitConditionReplacement(value, ctx)
  })

export type AttackOnHit = z.infer<typeof attackOnHitSchema>
export type AttackOnHitDraft = z.infer<typeof attackOnHitDraftSchema>
