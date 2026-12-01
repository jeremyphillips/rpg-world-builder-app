import { z } from 'zod'

export const spellApplicationPatternUnitLabelSchema = z.object({
  singular: z.string().min(1),
  plural: z.string().min(1),
})

export type SpellApplicationPatternUnitLabel = z.infer<
  typeof spellApplicationPatternUnitLabelSchema
>

export const spellApplicationPatternFixedCountSchema = z.object({
  type: z.literal('fixed'),
  value: z.number().int().min(1),
})

export type SpellApplicationPatternFixedCount = z.infer<
  typeof spellApplicationPatternFixedCountSchema
>

export const spellApplicationPatternProjectilesSchema = z.object({
  kind: z.literal('projectiles'),
  count: spellApplicationPatternFixedCountSchema,
  unitLabel: spellApplicationPatternUnitLabelSchema.optional(),
  applicationMode: z.literal('per-projectile'),
})

export type SpellApplicationPatternProjectiles = z.infer<
  typeof spellApplicationPatternProjectilesSchema
>

export const spellApplicationPatternSchema = z.discriminatedUnion('kind', [
  spellApplicationPatternProjectilesSchema,
])

export type SpellApplicationPattern = z.infer<typeof spellApplicationPatternSchema>
