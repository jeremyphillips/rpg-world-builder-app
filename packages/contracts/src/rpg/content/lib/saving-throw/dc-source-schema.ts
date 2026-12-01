import { z } from 'zod'

import { abilitySchema } from '../../../vocab/ability'

export const SAVE_DC_MIN = 1
export const SAVE_DC_MAX = 40
export const DEFAULT_FIXED_SAVE_DC = 15

export const fixedSaveDcSchema = z
  .number()
  .int()
  .min(SAVE_DC_MIN, `Save DC must be at least ${SAVE_DC_MIN}.`)
  .max(SAVE_DC_MAX, `Save DC cannot exceed ${SAVE_DC_MAX}.`)

/** Ability used to calculate a spell save DC, or a shared spellcasting entry. */
export const castingAbilitySchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('ability'), ability: abilitySchema }),
  z.object({ kind: z.literal('shared'), entryId: z.string().min(1) }),
])

export type CastingAbility = z.infer<typeof castingAbilitySchema>

/** Default proficiency when an ability-based save DC source omits `proficient`. */
export const SAVE_METHOD_ABILITY_PROFICIENCY_DEFAULT = true as const

/** Authoring-time DC source on `EffectResolution.method` saving throws. */
export const saveMethodDcSourceSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('fixed'),
    dc: fixedSaveDcSchema,
  }),
  z.object({
    kind: z.literal('ability'),
    ability: abilitySchema,
    proficient: z.boolean().default(SAVE_METHOD_ABILITY_PROFICIENCY_DEFAULT),
  }),
  z.object({
    kind: z.literal('spellcasting'),
    castingAbility: castingAbilitySchema,
  }),
  z.object({
    kind: z.literal('caster'),
  }),
])

export type SaveMethodDcSource = z.infer<typeof saveMethodDcSourceSchema>

const draftCastingAbilityInnerSchema = z.object({
  kind: z.enum(['ability', 'shared']).optional(),
  ability: abilitySchema.optional(),
  entryId: z.string().optional(),
})

/** In-progress save method DC source (partial until publish). */
export const saveMethodDcSourceDraftSchema = z
  .object({
    kind: z.enum(['fixed', 'ability', 'spellcasting', 'caster']).optional(),
    dc: fixedSaveDcSchema.optional(),
    ability: abilitySchema.optional(),
    proficient: z.boolean().optional(),
    castingAbility: draftCastingAbilityInnerSchema.optional(),
  })
  .optional()
