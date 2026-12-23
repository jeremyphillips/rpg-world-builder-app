import { z } from 'zod'

import { magicInitiateSpellListSlugSchema } from '../../../content/feat/feat-creation'
import { abilitySchema } from '../../../vocab/ability'

// ---------------------------------------------------------------------------
// Per-occurrence feat configuration stored on the builder draft.
// ---------------------------------------------------------------------------

export const featPickSimpleConfigurationSchema = z.object({
  kind: z.literal('simple'),
})

export const featPickAbilityScoreImprovementConfigurationSchema = z.object({
  kind: z.literal('abilityScoreImprovement'),
  mode: z.enum(['plus2', 'split']),
  abilities: z.array(abilitySchema).min(1).max(2),
})

export const featPickMagicInitiateConfigurationSchema = z.object({
  kind: z.literal('magicInitiate'),
  list: magicInitiateSpellListSlugSchema,
  castingAbility: abilitySchema,
})

export const featPickGrapplerConfigurationSchema = z.object({
  kind: z.literal('grappler'),
  ability: z.enum(['str', 'dex']),
})

export const featPickEpicBoonConfigurationSchema = z.object({
  kind: z.literal('epicBoon'),
  ability: abilitySchema,
})

export const featPickExclusiveBranchConfigurationSchema = z.object({
  kind: z.literal('exclusiveBranch'),
  optionId: z.string().min(1),
})

export const featPickConfigurationSchema = z.discriminatedUnion('kind', [
  featPickSimpleConfigurationSchema,
  featPickAbilityScoreImprovementConfigurationSchema,
  featPickMagicInitiateConfigurationSchema,
  featPickGrapplerConfigurationSchema,
  featPickEpicBoonConfigurationSchema,
  featPickExclusiveBranchConfigurationSchema,
])

export type FeatPickConfiguration = z.infer<typeof featPickConfigurationSchema>
