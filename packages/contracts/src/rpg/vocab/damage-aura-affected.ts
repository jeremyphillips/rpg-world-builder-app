import { vocabEnumFromEntries, keysFromEntries } from './enum-schema'
import type { GameTermEntry, VocabularyTerm } from './types'

export const DAMAGE_AURA_AFFECTED_TERM = {
  label: 'Affected creatures',
  description: 'Which creatures in the aura take damage.',
  sentence: {
    singular: 'affected creature',
    plural: 'affected creatures',
  },
} as const satisfies VocabularyTerm

export const DAMAGE_AURA_AFFECTED_ENTRIES = {
  each: {
    label: 'Each creature',
    description: 'Every creature in the emanation.',
    sentence: {
      singular: 'each creature',
      plural: 'each creature',
    },
  },
  choice: {
    label: 'Creatures of its choice',
    description: 'Creatures the creature selects in the emanation.',
    sentence: {
      singular: "each creature of the creature's choice",
      plural: "each creature of the creature's choice",
    },
  },
} as const satisfies Record<string, GameTermEntry>

export type DamageAuraAffected = keyof typeof DAMAGE_AURA_AFFECTED_ENTRIES

export const DAMAGE_AURA_AFFECTED_IDS = keysFromEntries(DAMAGE_AURA_AFFECTED_ENTRIES)

export const damageAuraAffectedSchema = vocabEnumFromEntries(DAMAGE_AURA_AFFECTED_ENTRIES)
