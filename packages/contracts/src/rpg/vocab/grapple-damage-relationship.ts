import { vocabEnumFromEntries, keysFromEntries } from './enum-schema'
import type { GameTermEntry, VocabularyTerm } from './types'

export const GRAPPLE_DAMAGE_RELATIONSHIP_TERM = {
  label: 'Grapple relationship',
  description: 'Which grappling creatures take damage from the trait.',
  sentence: {
    singular: 'grapple relationship',
    plural: 'grapple relationships',
  },
} as const satisfies VocabularyTerm

export const GRAPPLE_DAMAGE_RELATIONSHIP_ENTRIES = {
  grappling: {
    label: 'Creatures it is grappling',
    description: 'Creatures this creature is grappling.',
    sentence: {
      singular: 'any creature it is grappling',
      plural: 'any creatures it is grappling',
    },
  },
  'grappled-by': {
    label: 'Creatures grappling it',
    description: 'Creatures that are grappling this creature.',
    sentence: {
      singular: 'any creature grappling it',
      plural: 'any creatures grappling it',
    },
  },
} as const satisfies Record<string, GameTermEntry>

export type GrappleDamageRelationship = keyof typeof GRAPPLE_DAMAGE_RELATIONSHIP_ENTRIES

export const GRAPPLE_DAMAGE_RELATIONSHIP_IDS = keysFromEntries(GRAPPLE_DAMAGE_RELATIONSHIP_ENTRIES)

export const grappleDamageRelationshipSchema = vocabEnumFromEntries(
  GRAPPLE_DAMAGE_RELATIONSHIP_ENTRIES,
)
