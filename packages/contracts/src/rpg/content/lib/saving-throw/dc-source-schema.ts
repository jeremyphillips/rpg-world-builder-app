import { z } from 'zod'

import {
  ABILITY_CALCULATION_PROFICIENCY_DEFAULT,
  abilityCalculationPublishSchema,
  draftAbilityReferenceInnerSchema,
} from '../ability-reference'

export const SAVE_DC_MIN = 1
export const SAVE_DC_MAX = 40
export const DEFAULT_FIXED_SAVE_DC = 15

export const fixedSaveDcSchema = z
  .number()
  .int()
  .min(SAVE_DC_MIN, `Save DC must be at least ${SAVE_DC_MIN}.`)
  .max(SAVE_DC_MAX, `Save DC cannot exceed ${SAVE_DC_MAX}.`)

/** Authoring-time DC source on `EffectResolution.method` saving throws. */
export const saveMethodDcSourceSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('fixed'),
    dc: fixedSaveDcSchema,
  }),
  z
    .object({
      kind: z.literal('ability'),
    })
    .extend(abilityCalculationPublishSchema.shape),
  z.object({
    kind: z.literal('caster'),
  }),
])

export type SaveMethodDcSource = z.infer<typeof saveMethodDcSourceSchema>

/** In-progress save method DC source (partial until publish). */
export const saveMethodDcSourceDraftSchema = z
  .object({
    kind: z.enum(['fixed', 'ability', 'caster']).optional(),
    dc: fixedSaveDcSchema.optional(),
    reference: draftAbilityReferenceInnerSchema.optional(),
    proficient: z.boolean().optional(),
  })
  .optional()

export { ABILITY_CALCULATION_PROFICIENCY_DEFAULT }
