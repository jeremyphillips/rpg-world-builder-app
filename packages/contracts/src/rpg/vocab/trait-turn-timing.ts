import { vocabEnumFromEntries, keysFromEntries } from './enum-schema'
import type { GameTermEntry, VocabularyTerm } from './types'

// ---------------------------------------------------------------------------
// Turn timing — start or end of a repeating turn (Damage Aura, etc.).
// ---------------------------------------------------------------------------

export const TRAIT_TURN_TIMING_TERM = {
  label: 'Turn Timing',
  description: 'When during a turn a repeating trait effect applies.',
  sentence: {
    singular: 'turn timing',
    plural: 'turn timings',
  },
} as const satisfies VocabularyTerm

export const TRAIT_TURN_TIMING_ENTRIES = {
  start: {
    label: 'Start of its turn',
    description: 'Applies at the start of each of the creature’s turns.',
    sentence: {
      singular: 'At the start of each of its turns',
      plural: 'At the start of each of its turns',
    },
  },
  end: {
    label: 'End of its turn',
    description: 'Applies at the end of each of the creature’s turns.',
    sentence: {
      singular: 'At the end of each of its turns',
      plural: 'At the end of each of its turns',
    },
  },
} as const satisfies Record<string, GameTermEntry>

export type TraitTurnTiming = keyof typeof TRAIT_TURN_TIMING_ENTRIES

export const TRAIT_TURN_TIMING_IDS = keysFromEntries(TRAIT_TURN_TIMING_ENTRIES)

export const traitTurnTimingSchema = vocabEnumFromEntries(TRAIT_TURN_TIMING_ENTRIES)
