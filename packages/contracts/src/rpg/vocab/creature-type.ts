import { z } from 'zod'

import type { VocabularyTerm } from './types'
import { languageIdSchema } from './language'
import { monsterRecommendationsSchema } from './monster-recommendations'
import {
  vocabularyOptionIdSchema,
  vocabularySeedOptionSchema,
  type VocabularyOptionSetId,
} from './vocabulary'

export {
  monsterActionFamilyRecommendationSchema,
  monsterRecommendationsPatchSchema,
  monsterRecommendationsSchema,
  monsterActionFamilySetsEqual,
  vocabularyStringSetsEqual,
} from './monster-recommendations'
export type {
  MonsterActionFamilyRecommendation,
  MonsterRecommendations,
  MonsterRecommendationsPatch,
} from './monster-recommendations'

// ---------------------------------------------------------------------------
// Creature types — SRD 5.2.1 taxonomy shared by species, monsters, and character
// sheets. Seed data lives in `@rpg/catalog/vocabulary`; campaign rules may
// restrict which types are allowed on character sheets (PC and NPC).
// ---------------------------------------------------------------------------

export const CREATURE_TYPE_TERM = {
  label: 'Creature Type',
  description: 'Taxonomic classification shared by species and monsters.',
  sentence: {
    singular: 'creature type',
    plural: 'creature types',
  },
} as const satisfies VocabularyTerm

export const CREATURE_TYPE_SET_ID = 'creature-types' as const satisfies VocabularyOptionSetId

/**
 * Primitive shape for stored creature type ids. Catalog membership is validated
 * against the campaign-resolved vocabulary, not the system seed list alone.
 */
export const creatureTypeSchema = vocabularyOptionIdSchema

export type CreatureTypeId = z.infer<typeof creatureTypeSchema>

/** Extended catalog seed row — language affinities are validated at catalog load. */
export const creatureTypeSeedOptionSchema = vocabularySeedOptionSchema.extend({
  languageAffinities: z.array(languageIdSchema).optional(),
  monsterRecommendations: monsterRecommendationsSchema.optional(),
})

export type CreatureTypeSeedOption = z.infer<typeof creatureTypeSeedOptionSchema>
