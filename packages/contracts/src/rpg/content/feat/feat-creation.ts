import { z } from 'zod'

import { overlaySlugList } from '../lib/system-overlay/overlay-presets'
import { abilitySchema } from '../../vocab/ability'

// ---------------------------------------------------------------------------
// Structured builder-active feat mechanics (creation flow). Display prose stays
// in benefit.sections; these fields drive eligibility and configuration only.
// ---------------------------------------------------------------------------

export const MAGIC_INITIATE_SPELL_LIST_SLUGS = ['cleric', 'druid', 'wizard'] as const
export const magicInitiateSpellListSlugSchema = z.enum(MAGIC_INITIATE_SPELL_LIST_SLUGS)

export const featCreationSkilledSchema = z.object({
  kind: z.literal('skilled'),
  proficiencyChoices: z.number().int().min(1),
})

export const featCreationMagicInitiateSchema = z.object({
  kind: z.literal('magicInitiate'),
  cantripCount: z.literal(2),
  level1SpellCount: z.literal(1),
  spellLists: overlaySlugList(magicInitiateSpellListSlugSchema).min(1),
})

export const featCreationGrapplerSchema = z.object({
  kind: z.literal('grappler'),
  abilityIncrease: z.literal(1),
  abilityScoreCap: z.literal(20),
  abilities: overlaySlugList(z.enum(['str', 'dex']))
    .min(2)
    .max(2),
})

export const featCreationAbilityScoreImprovementSchema = z.object({
  kind: z.literal('abilityScoreImprovement'),
  modes: overlaySlugList(z.enum(['plus2', 'split']))
    .min(2)
    .max(2),
  abilityScoreCap: z.literal(20),
})

export const featCreationEpicBoonSchema = z.object({
  kind: z.literal('epicBoon'),
  abilityIncrease: z.literal(1),
  abilityScoreCap: z.literal(30),
  targetAbilities: overlaySlugList(abilitySchema).min(1),
})

export const featCreationSchema = z.discriminatedUnion('kind', [
  featCreationSkilledSchema,
  featCreationMagicInitiateSchema,
  featCreationGrapplerSchema,
  featCreationAbilityScoreImprovementSchema,
  featCreationEpicBoonSchema,
])

export type FeatCreation = z.infer<typeof featCreationSchema>

export const featRepeatableConstraintSchema = z.object({
  kind: z.literal('distinctSpellList'),
})

export type FeatRepeatableConstraint = z.infer<typeof featRepeatableConstraintSchema>
