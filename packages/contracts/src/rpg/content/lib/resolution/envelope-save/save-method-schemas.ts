import { z } from 'zod'

import { abilitySchema } from '../../../../vocab/ability'
import {
  saveMethodDcSourceDraftSchema,
  saveMethodDcSourceSchema,
} from '../../saving-throw/dc-source-schema'

export const resolutionSavingThrowMethodSchema = z
  .object({
    kind: z.literal('saving-throw'),
    ability: abilitySchema,
    dcSource: saveMethodDcSourceSchema,
  })
  .strict()

export const resolutionSavingThrowMethodDraftSchema = z
  .object({
    kind: z.literal('saving-throw'),
    ability: abilitySchema.optional(),
    dcSource: saveMethodDcSourceDraftSchema,
  })
  .strict()

/** Narrows canonical saving-throw method ability for locked-sentence traits (Fear Aura, Stench). */
export function lockSavingThrowMethodAbility(ability: 'wis' | 'con') {
  return {
    publish: resolutionSavingThrowMethodSchema.safeExtend({
      ability: z.literal(ability),
    }),
    draft: resolutionSavingThrowMethodDraftSchema.safeExtend({
      ability: z.literal(ability).optional(),
    }),
  }
}
