import { vocabEnumFromEntries, keysFromEntries } from './enum-schema'
import type { GameTermEntry, VocabularyTerm } from './types'

export const ELEMENTAL_FORM_SPACE_TERM = {
  label: 'Occupied space',
  description: 'Whose space the creature can enter and stop in.',
  sentence: {
    singular: 'occupied space',
    plural: 'occupied spaces',
  },
} as const satisfies VocabularyTerm

export const ELEMENTAL_FORM_SPACE_ENTRIES = {
  any: {
    label: 'Any creature',
    description: "Any creature's space.",
    sentence: {
      singular: "a creature's space",
      plural: "creatures' spaces",
    },
  },
  enemy: {
    label: 'Enemies only',
    description: "An enemy's space only.",
    sentence: {
      singular: "an enemy's space",
      plural: "enemies' spaces",
    },
  },
} as const satisfies Record<string, GameTermEntry>

export type ElementalFormSpace = keyof typeof ELEMENTAL_FORM_SPACE_ENTRIES

export const ELEMENTAL_FORM_SPACE_IDS = keysFromEntries(ELEMENTAL_FORM_SPACE_ENTRIES)

export const elementalFormSpaceSchema = vocabEnumFromEntries(ELEMENTAL_FORM_SPACE_ENTRIES)
