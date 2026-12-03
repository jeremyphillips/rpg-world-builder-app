import { z } from 'zod'

import { abilitySchema } from '../../../vocab/ability'

/** Explicit ability score or shared spellcasting profile reference. */
export const abilityReferenceSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('ability'), ability: abilitySchema }),
  z.object({ kind: z.literal('shared'), entryId: z.string().min(1) }),
])

export type AbilityReference = z.infer<typeof abilityReferenceSchema>

export const draftAbilityReferenceInnerSchema = z.object({
  kind: z.enum(['ability', 'shared']).optional(),
  ability: abilitySchema.optional(),
  entryId: z.string().optional(),
})

/** Default proficiency when an ability calculation omits `proficient`. */
export const ABILITY_CALCULATION_PROFICIENCY_DEFAULT = true as const

/** Shared `{ reference, proficient }` fragment for saves and attack bonuses. */
export const abilityCalculationPublishSchema = z.object({
  reference: abilityReferenceSchema,
  proficient: z.boolean().default(ABILITY_CALCULATION_PROFICIENCY_DEFAULT),
})

export type AbilityCalculation = z.infer<typeof abilityCalculationPublishSchema>

export const abilityCalculationDraftSchema = z.object({
  reference: draftAbilityReferenceInnerSchema.optional(),
  proficient: z.boolean().optional(),
})

export type AbilityCalculationDraft = z.infer<typeof abilityCalculationDraftSchema>

export function abilityCalculationSchema(mode: 'published' | 'draft') {
  return mode === 'draft' ? abilityCalculationDraftSchema : abilityCalculationPublishSchema
}
