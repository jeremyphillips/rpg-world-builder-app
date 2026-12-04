import { keysFromEntries } from '../enum-schema'
import type { GameTermEntry, VocabularyTerm } from '../types'

export const CREATURE_DAMAGE_DEFENSE_LIST_TERM = {
  label: 'Creature damage defense list',
  description: 'Vulnerability, resistance, or immunity list on a creature stat block.',
  sentence: {
    singular: 'creature damage defense list',
    plural: 'creature damage defense lists',
  },
} as const satisfies VocabularyTerm

type CreatureDamageDefenseListEntry = GameTermEntry & { readonly noun: string }

export const CREATURE_DAMAGE_DEFENSE_LIST_ENTRIES = {
  vulnerabilities: {
    label: 'Vulnerabilities',
    description: 'Damage types the creature takes extra damage from.',
    noun: 'vulnerability',
  },
  resistances: {
    label: 'Resistances',
    description: 'Damage types the creature takes reduced damage from.',
    noun: 'resistance',
  },
  immunities: {
    label: 'Immunities',
    description: 'Damage types the creature ignores.',
    noun: 'immunity',
  },
} as const satisfies Record<string, CreatureDamageDefenseListEntry>

export type CreatureDamageDefenseList = keyof typeof CREATURE_DAMAGE_DEFENSE_LIST_ENTRIES

/** Cross-list iteration order (vulnerability → resistance → immunity). */
export const CREATURE_DAMAGE_DEFENSE_LISTS = keysFromEntries(CREATURE_DAMAGE_DEFENSE_LIST_ENTRIES)

export const CREATURE_DAMAGE_DEFENSE_LIST_NOUNS = {
  vulnerabilities: CREATURE_DAMAGE_DEFENSE_LIST_ENTRIES.vulnerabilities.noun,
  resistances: CREATURE_DAMAGE_DEFENSE_LIST_ENTRIES.resistances.noun,
  immunities: CREATURE_DAMAGE_DEFENSE_LIST_ENTRIES.immunities.noun,
} as const
