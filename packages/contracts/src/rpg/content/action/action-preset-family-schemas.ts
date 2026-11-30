import { z } from 'zod'

import { limitedUseDraftSchema, limitedUseSchema } from '../../primitives/limited-use'
import { damageTypeIdSchema } from '../../vocab/damage'
import { naturalAttackFormSchema } from '../../vocab/action/natural-attack-form'
import { reachFeetSchema } from '../../vocab/attack/melee-reach'
import { weaponModeSchema } from '../../vocab/weapon'
import { weaponDamageDraftSchema, weaponDamageSchema } from '../equipment/weapon-variant'
import { effectResolutionSchema } from '../lib/resolution/schema'
import { abilitySchema } from '../../vocab/ability'

const actionPresetDcSourceSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('ability'), ability: abilitySchema, proficient: z.boolean() }),
  z.object({
    kind: z.literal('spellcasting'),
    castingAbility: z.union([
      z.object({ kind: z.literal('ability'), ability: z.string() }),
      z.object({ kind: z.literal('shared'), entryId: z.string().min(1) }),
    ]),
  }),
])

export const naturalWeaponPresetPublishSchema = z
  .object({
    form: naturalAttackFormSchema,
    mode: weaponModeSchema,
    reach: reachFeetSchema,
    damage: weaponDamageSchema,
    damageType: damageTypeIdSchema,
  })
  .strict()

export const naturalWeaponPresetDraftSchema = z
  .object({
    form: naturalAttackFormSchema.optional(),
    mode: weaponModeSchema.optional(),
    reach: reachFeetSchema.optional(),
    damage: weaponDamageDraftSchema.optional(),
    damageType: damageTypeIdSchema.optional(),
  })
  .strict()

export const savePresetPublishSchema = z
  .object({
    dcSource: actionPresetDcSourceSchema,
    resolution: effectResolutionSchema,
    limitedUse: limitedUseSchema.optional(),
  })
  .strict()

export const savePresetDraftSchema = z
  .object({
    dcSource: actionPresetDcSourceSchema.optional(),
    resolution: effectResolutionSchema.optional(),
    limitedUse: limitedUseDraftSchema.optional(),
  })
  .strict()
