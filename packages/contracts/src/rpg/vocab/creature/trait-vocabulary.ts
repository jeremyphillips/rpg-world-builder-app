import { LEGENDARY_RESISTANCE_LABEL } from './legendary-resistance-label'
import { keysFromEntries } from '../enum-schema'
import type { GameTermEntry, VocabularyTerm } from '../types'
import { getAbilityCompactLabel } from '../ability'

import { CREATURE_TRAIT_SEARCH_TERMS } from './trait-vocabulary-search-terms'

/**
 * Identity and discovery copy for reusable creature traits.
 * Descriptions are add-menu summaries. Stat-block sentences live on the preset.
 * Curated picker keywords live in `trait-vocabulary-search-terms.ts`.
 */
export const CREATURE_TRAIT_VOCABULARY_TERM = {
  label: 'Creature trait',
  description: 'A reusable stat-block trait identified for the add menu.',
  sentence: {
    singular: 'creature trait',
    plural: 'creature traits',
  },
} as const satisfies VocabularyTerm

export const CREATURE_TRAIT_GROUP_TERM = {
  label: 'Creature trait group',
  description: 'Menu group for a reusable creature trait.',
  sentence: {
    singular: 'creature trait group',
    plural: 'creature trait groups',
  },
} as const satisfies VocabularyTerm

export const CREATURE_TRAIT_GROUP_ENTRIES = {
  environment: {
    label: 'Environment',
    description: 'Breath, light, and terrain.',
  },
  movement: {
    label: 'Movement',
    description: 'How the creature moves.',
  },
  combat: {
    label: 'Combat',
    description: 'Attacks, damage, and survival.',
  },
  form: {
    label: 'Form',
    description: 'The creature’s shape.',
  },
  general: {
    label: 'General',
    description: 'Other reusable traits.',
  },
} as const satisfies Record<string, GameTermEntry>

export type CreatureTraitGroup = keyof typeof CREATURE_TRAIT_GROUP_ENTRIES

export const CREATURE_TRAIT_GROUPS = keysFromEntries(CREATURE_TRAIT_GROUP_ENTRIES)

export type CreatureTraitVocabularyEntry = GameTermEntry & {
  readonly group: CreatureTraitGroup
  readonly searchTerms?: readonly string[]
  /** Acquisition menu aliases — searchable and shown as “Also known as” copy. */
  readonly aliases?: readonly string[]
}

export const CREATURE_TRAIT_VOCABULARY_ENTRIES = {
  amphibiousness: {
    label: 'Amphibiousness',
    description: 'Breathe air and water, with an optional submersion requirement.',
    group: 'environment',
  },
  'ice-walk': {
    label: 'Ice Walk',
    description: 'Climb ice and snow at no extra cost.',
    group: 'environment',
  },
  agile: {
    label: 'Agile',
    description: 'Leave reach without Opportunity Attacks.',
    group: 'movement',
  },
  'flexible-form': {
    label: 'Flexible Form',
    description: 'Moves through narrow spaces without expending extra movement to do so.',
    group: 'movement',
  },
  'earth-glide': {
    label: 'Earth Glide',
    description: 'Burrows through unworked earth and stone.',
    group: 'movement',
  },
  flyby: {
    label: 'Flyby',
    description: 'Fly out of reach without Opportunity Attacks.',
    group: 'movement',
  },
  'incorporeal-movement': {
    label: 'Incorporeal Movement',
    description: 'Passes through creatures and objects.',
    group: 'movement',
  },
  'running-leap': {
    label: 'Running Leap',
    description: 'Extend a Long Jump after a running start.',
    group: 'movement',
  },
  'spider-climb': {
    label: 'Spider Climb',
    description: 'Climbs walls and ceilings without checks.',
    group: 'movement',
  },
  tunneler: {
    label: 'Tunneler',
    description: 'Burrow through rock and leave a tunnel.',
    group: 'movement',
  },
  'web-walker': {
    label: 'Web Walker',
    description: 'Ignore webs and sense creatures on them.',
    group: 'movement',
  },
  'damage-absorption': {
    label: 'Damage Absorption',
    description:
      'Regain Hit Points when subjected to a selected damage type, optionally negating the damage.',
    group: 'combat',
  },
  'magic-resistance': {
    label: 'Magic Resistance',
    description: 'Advantage on saves against magic.',
    group: 'combat',
  },
  'pack-tactics': {
    label: 'Pack Tactics',
    description: 'Gain Advantage on attacks near allies.',
    group: 'combat',
  },
  'siege-monster': {
    label: 'Siege Monster',
    description: 'Double damage to objects and structures.',
    group: 'combat',
  },
  'undead-fortitude': {
    label: 'Undead Fortitude',
    description: `A ${getAbilityCompactLabel('con')} save can leave it at 1 HP.`,
    group: 'combat',
  },
  'immutable-form': {
    label: 'Immutable Form',
    description: 'Cannot shape-shift.',
    group: 'form',
  },
  abduct: {
    label: 'Abduct',
    description: 'Moves grappled creatures at no extra cost.',
    group: 'movement',
  },
  'divine-awareness': {
    label: 'Divine Awareness',
    description: 'Detect spoken lies.',
    group: 'general',
  },
  inscrutable: {
    label: 'Inscrutable',
    description: 'Block remote observation; Insight checks have Disadvantage.',
    group: 'general',
  },
  'demonic-restoration': {
    label: 'Demonic Restoration',
    description: 'Reforms instantly in the Abyss.',
    group: 'form',
  },
  'diabolical-restoration': {
    label: 'Diabolical Restoration',
    description: 'Reforms instantly in the Nine Hells.',
    group: 'form',
  },
  'exalted-restoration': {
    label: 'Exalted Restoration',
    description: 'Reforms instantly in Mount Celestia.',
    group: 'form',
  },
  'fiendish-restoration': {
    label: 'Fiendish Restoration',
    description: 'Reforms instantly in the Nine Hells.',
    group: 'form',
  },
  wishes: {
    label: 'Wishes',
    description: 'May know Wish and cast it for others.',
    group: 'general',
  },
  'blood-frenzy': {
    label: 'Blood Frenzy',
    description: 'Gain Advantage on attacks against wounded foes.',
    group: 'combat',
  },
  'bloodied-frenzy': {
    label: 'Bloodied Frenzy',
    description: 'Advantage on attacks and saves while Bloodied.',
    group: 'combat',
  },
  'beast-of-burden': {
    label: 'Beast of Burden',
    description: 'Carries as if one size larger.',
    group: 'general',
  },
  jumper: {
    label: 'Jumper',
    description: `Use ${getAbilityCompactLabel('dex')} to determine jump distance.`,
    group: 'movement',
  },
  ephemeral: {
    label: 'Ephemeral',
    description: 'Cannot wear or carry anything.',
    group: 'form',
  },
  invisibility: {
    label: 'Invisibility',
    description: 'Remain Invisible.',
    group: 'form',
  },
  'light-sensitivity': {
    label: 'Light Sensitivity',
    description: 'Impose Disadvantage on selected rolls under specified light exposure.',
    group: 'environment',
  },
  'blurred-form': {
    label: 'Blurred Form',
    description: 'Impose Disadvantage on incoming attacks.',
    group: 'form',
  },
  reactive: {
    label: 'Reactive',
    description: 'One Reaction on every turn.',
    group: 'combat',
  },
  evasion: {
    label: 'Evasion',
    description: `Take no damage on a successful halving ${getAbilityCompactLabel('dex')} save.`,
    group: 'combat',
  },
  'speak-with-beasts-and-plants': {
    label: 'Speak with Beasts and Plants',
    description: 'Talk with Beasts and Plants.',
    group: 'form',
  },
  freeze: {
    label: 'Freeze',
    description: 'Cold damage temporarily reduces Speed.',
    group: 'combat',
  },
  'damage-aura': {
    label: 'Damage Aura',
    description: 'Deal damage to nearby creatures at a specified time.',
    group: 'combat',
  },
  'grapple-damage': {
    label: 'Grapple Damage',
    description: 'Deal damage to creatures involved in grappling.',
    group: 'combat',
  },
  'elemental-form': {
    label: 'Elemental Form',
    description: 'Move through narrow spaces and occupy the spaces of other creatures.',
    group: 'form',
  },
  'death-burst': {
    label: 'Death Burst',
    description: 'Produce a damaging effect when the creature dies.',
    group: 'combat',
  },
  'difficult-terrain-aura': {
    label: 'Difficult Terrain Aura',
    description: 'Make nearby ground Difficult Terrain.',
    group: 'environment',
    aliases: ['Aberrant Ground'],
  },
  'aura-of-authority': {
    label: 'Aura of Authority',
    description: 'Grant Advantage to itself and nearby allies.',
    group: 'combat',
  },
  'fear-aura': {
    label: 'Fear Aura',
    description: 'Frighten enemies that start nearby.',
    group: 'combat',
  },
  'bloodied-fury': {
    label: 'Bloodied Fury',
    description: 'Advantage on attacks while Bloodied.',
    group: 'combat',
  },
  'ethereal-sight': {
    label: 'Ethereal Sight',
    description: 'Sees into the Ethereal Plane.',
    group: 'environment',
  },
  mimicry: {
    label: 'Mimicry',
    description: 'Copies sounds; Insight reveals imitations.',
    group: 'form',
  },
  berserk: {
    label: 'Berserk',
    description: 'May lose control when Bloodied.',
    group: 'combat',
  },
  'elemental-restoration': {
    label: 'Elemental Restoration',
    description: 'Returns to its home plane days later.',
    group: 'form',
  },
  stench: {
    label: 'Stench',
    description: 'Apply the Poisoned condition to creatures that start nearby.',
    group: 'combat',
  },
  'hold-breath': {
    label: 'Hold Breath',
    description: 'Hold breath for a set duration.',
    group: 'environment',
  },
  illumination: {
    label: 'Illumination',
    description: 'Sheds bright and dim light.',
    group: 'environment',
  },
  'water-breathing': {
    label: 'Water Breathing',
    description: 'Breathes only underwater.',
    group: 'environment',
  },
  'standing-leap': {
    label: 'Standing Leap',
    description: 'Jump without a running start.',
    group: 'movement',
  },
  'legendary-resistance': {
    label: LEGENDARY_RESISTANCE_LABEL,
    description: 'Turn a failed saving throw into a success.',
    group: 'combat',
  },
  regeneration: {
    label: 'Regeneration',
    description: 'Regain Hit Points at the start of its turn.',
    group: 'combat',
  },
  swarm: {
    label: 'Swarm',
    description: 'Occupy spaces and pass through tiny gaps.',
    group: 'form',
  },
} as const satisfies Record<string, CreatureTraitVocabularyEntry>

export type CreatureTraitVocabularyId = keyof typeof CREATURE_TRAIT_VOCABULARY_ENTRIES

export const CREATURE_TRAIT_VOCABULARY_IDS = keysFromEntries(CREATURE_TRAIT_VOCABULARY_ENTRIES)

export function getCreatureTraitVocabularyEntry(
  id: string,
): CreatureTraitVocabularyEntry | undefined {
  return CREATURE_TRAIT_VOCABULARY_ENTRIES[id as CreatureTraitVocabularyId]
}

export function getCreatureTraitGroupEntry(id: string): GameTermEntry | undefined {
  return CREATURE_TRAIT_GROUP_ENTRIES[id as CreatureTraitGroup]
}

export function getCreatureTraitSearchTerms(id: string): readonly string[] {
  const fromEntry = getCreatureTraitVocabularyEntry(id)?.searchTerms
  if (fromEntry?.length) return fromEntry
  return CREATURE_TRAIT_SEARCH_TERMS[id as keyof typeof CREATURE_TRAIT_SEARCH_TERMS] ?? []
}

export function getCreatureTraitAliases(id: string): readonly string[] {
  return getCreatureTraitVocabularyEntry(id)?.aliases ?? []
}
