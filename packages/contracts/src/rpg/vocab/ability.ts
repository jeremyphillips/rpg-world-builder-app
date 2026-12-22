import { z } from 'zod'

import { vocabEnumFromEntries, keysFromEntries } from './enum-schema'
import { getTermCompactLabel, getTermSentenceForm } from './types'
import type { GameTermEntry, VocabularyTerm } from './types'
import { abilityValidationMessages } from './ability-messages'

// ---------------------------------------------------------------------------
// Abilities — the six creature ability scores (shared by classes, monsters,
// and characters). `class.ts` references ability *ids* only, not scores.
// ---------------------------------------------------------------------------

export const ABILITY_SCORE_TERM = {
  label: 'Ability Score',
  description: 'One of the six fundamental attributes of a creature.',
  sentence: {
    singular: 'ability score',
    plural: 'ability scores',
  },
} as const satisfies VocabularyTerm

export const ABILITY_ENTRIES = {
  str: {
    label: 'Strength',
    compactLabel: 'STR',
    description: 'Physical might',
    sentence: {
      singular: 'strength',
      plural: 'strength',
    },
  },
  dex: {
    label: 'Dexterity',
    compactLabel: 'DEX',
    description: 'Agility, reflexes, and balance',
    sentence: {
      singular: 'dexterity',
      plural: 'dexterity',
    },
  },
  con: {
    label: 'Constitution',
    compactLabel: 'CON',
    description: 'Health and stamina',
    sentence: {
      singular: 'constitution',
      plural: 'constitution',
    },
  },
  int: {
    label: 'Intelligence',
    compactLabel: 'INT',
    description: 'Reasoning and memory',
    sentence: {
      singular: 'intelligence',
      plural: 'intelligence',
    },
  },
  wis: {
    label: 'Wisdom',
    compactLabel: 'WIS',
    description: 'Perceptiveness and mental fortitude',
    sentence: {
      singular: 'wisdom',
      plural: 'wisdom',
    },
  },
  cha: {
    label: 'Charisma',
    compactLabel: 'CHA',
    description: 'Force of personality',
    sentence: {
      singular: 'charisma',
      plural: 'charisma',
    },
  },
} as const satisfies Record<string, GameTermEntry>

export type Ability = keyof typeof ABILITY_ENTRIES

export const ABILITY_IDS = keysFromEntries(ABILITY_ENTRIES)

export const abilitySchema = vocabEnumFromEntries(ABILITY_ENTRIES)

/** Standard spellcasting abilities (INT / WIS / CHA). */
export const COMMON_SPELLCASTING_ABILITY_IDS = [
  'int',
  'wis',
  'cha',
] as const satisfies readonly Ability[]

/** Unusual spellcasting abilities (STR / DEX / CON) for homebrew or edge cases. */
export const ADVANCED_SPELLCASTING_ABILITY_IDS = [
  'str',
  'dex',
  'con',
] as const satisfies readonly Ability[]

export const SPELLCASTING_ABILITY_GROUP_LABELS = {
  common: 'Common abilities',
  advanced: 'Other abilities',
} as const

export type SpellcastingAbilityOptionGroup = {
  label: string
  options: { value: string; label: string }[]
}

function spellcastingAbilityOptionsForIds(
  ids: readonly Ability[],
): SpellcastingAbilityOptionGroup['options'] {
  return ids.map((id) => ({ value: id, label: ABILITY_ENTRIES[id].label }))
}

/** Grouped spellcasting ability options for authoring selects. */
export function buildGroupedSpellcastingAbilityOptions(): SpellcastingAbilityOptionGroup[] {
  return [
    {
      label: SPELLCASTING_ABILITY_GROUP_LABELS.common,
      options: spellcastingAbilityOptionsForIds(COMMON_SPELLCASTING_ABILITY_IDS),
    },
    {
      label: SPELLCASTING_ABILITY_GROUP_LABELS.advanced,
      options: spellcastingAbilityOptionsForIds(ADVANCED_SPELLCASTING_ABILITY_IDS),
    },
  ]
}

/** Returns the reference entry for an ability id, if known. */
export function getAbilityEntry(id: string): GameTermEntry | undefined {
  return ABILITY_ENTRIES[id as Ability]
}

/** Returns the display label for an ability id. Falls back to the raw value. */
export function getAbilityLabel(id: string): string {
  return getAbilityEntry(id)?.label ?? id
}

/** Returns the compact abbreviation for tight UI surfaces (STR, DEX, …). */
export function getAbilityCompactLabel(id: string): string {
  const entry = getAbilityEntry(id)
  if (entry) return getTermCompactLabel(entry)
  return id.toUpperCase()
}

/** Lowercase ability phrase for generated prose (e.g. spellcasting ability text). */
export function getAbilitySentenceForm(id: string, count = 1): string {
  const entry = getAbilityEntry(id)
  if (entry) return getTermSentenceForm(entry, count)
  return getTermSentenceForm({ label: id, description: '' }, count)
}

// ---------------------------------------------------------------------------
// Ability scores — bounds are context-dependent: character sheets (PC and NPC)
// cap at 20; monsters reach ~30. Groundwork for character/monster sheets; not
// used by class.ts.
// ---------------------------------------------------------------------------

export const ABILITY_SCORE_MIN = 1
export const CHARACTER_ABILITY_SCORE_MAX = 20
export const ABILITY_SCORE_MAX = 30

/** Score whose ability modifier is 0. Shared baseline for missing creature scores. */
export const NEUTRAL_ABILITY_SCORE = 10

/** All six ability scores at {@link NEUTRAL_ABILITY_SCORE}. */
export function neutralAbilityScores(): Record<Ability, number> {
  return {
    str: NEUTRAL_ABILITY_SCORE,
    dex: NEUTRAL_ABILITY_SCORE,
    con: NEUTRAL_ABILITY_SCORE,
    int: NEUTRAL_ABILITY_SCORE,
    wis: NEUTRAL_ABILITY_SCORE,
    cha: NEUTRAL_ABILITY_SCORE,
  }
}

function abilityScoreInRangeSchema(max: number) {
  const rangeMessage = abilityValidationMessages.scoreOutOfRange({
    min: ABILITY_SCORE_MIN,
    max,
  })

  return z.number().int().min(ABILITY_SCORE_MIN, rangeMessage).max(max, rangeMessage)
}

export const abilityScoreSchema = abilityScoreInRangeSchema(ABILITY_SCORE_MAX)

export const characterAbilityScoreSchema = abilityScoreInRangeSchema(CHARACTER_ABILITY_SCORE_MAX)
