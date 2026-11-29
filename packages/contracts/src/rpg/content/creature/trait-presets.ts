import {
  CREATURE_TRAIT_VOCABULARY_IDS,
  type CreatureTraitVocabularyId,
} from '../../vocab/creature/trait-vocabulary'

/** Stat-block sentence for a fixed creature trait. Labels live on the vocabulary entry. */
type CreatureTraitPreset = {
  sentence: (subject: string) => string
}

function capitalSubject(subject: string): string {
  if (!subject) return subject
  return subject.charAt(0).toUpperCase() + subject.slice(1)
}

/** Shared spider climb rule tail — unconditional and conditional sentences compose from this once. */
export const SPIDER_CLIMB_RULE_TAIL =
  ' can climb difficult surfaces, including along ceilings, without needing to make an ability check.' as const

/** Subject-led clause for conditional spider climb (e.g. after an “If …” prefix). */
export function formatSpiderClimbRuleClause(subject: string): string {
  return `${subject}${SPIDER_CLIMB_RULE_TAIL}`
}

function spiderClimbPresetSentence(subject: string): string {
  return `${capitalSubject(subject)}${SPIDER_CLIMB_RULE_TAIL}`
}

export const CREATURE_TRAIT_PRESET_ENTRIES = {
  amphibiousness: { sentence: () => '' },
  'ice-walk': {
    sentence: (subject) =>
      `${capitalSubject(subject)} can move across and climb icy surfaces without needing to make an ability check. Additionally, Difficult Terrain composed of ice or snow doesn't cost it extra movement.`,
  },
  agile: {
    sentence: (subject) =>
      `${capitalSubject(subject)} doesn't provoke an Opportunity Attack when it moves out of an enemy's reach.`,
  },
  amorphous: { sentence: () => '' },
  'earth-glide': {
    sentence: (subject) =>
      `${capitalSubject(subject)} can burrow through nonmagical, unworked earth and stone. While doing so, it doesn't disturb the material it moves through.`,
  },
  flyby: {
    sentence: (subject) =>
      `${capitalSubject(subject)} doesn't provoke an Opportunity Attack when it flies out of an enemy's reach.`,
  },
  'incorporeal-movement': { sentence: () => '' },
  'running-leap': { sentence: () => '' },
  'spider-climb': {
    sentence: spiderClimbPresetSentence,
  },
  tunneler: { sentence: () => '' },
  'web-walker': {
    sentence: (subject) =>
      `${capitalSubject(subject)} ignores movement restrictions caused by webs, and it knows the location of any other creature in contact with the same web.`,
  },
  'damage-absorption': { sentence: () => '' },
  'magic-resistance': {
    sentence: (subject) =>
      `${capitalSubject(subject)} has Advantage on saving throws against spells and other magical effects.`,
  },
  'pack-tactics': { sentence: () => '' },
  'siege-monster': {
    sentence: (subject) =>
      `${capitalSubject(subject)} deals double damage to objects and structures.`,
  },
  'undead-fortitude': { sentence: () => '' },
  'immutable-form': {
    sentence: (subject) => `${capitalSubject(subject)} can't shape-shift.`,
  },
  abduct: {
    sentence: (subject) =>
      `${capitalSubject(subject)} needn't spend extra movement to move a creature it is grappling.`,
  },
  'divine-awareness': {
    sentence: (subject) => `${capitalSubject(subject)} knows if it hears a lie.`,
  },
  inscrutable: {
    sentence: (subject) =>
      `No magic can observe ${subject} remotely or detect its thoughts without its permission. Wisdom (Insight) checks made to ascertain its intentions or sincerity are made with Disadvantage.`,
  },
  'demonic-restoration': {
    sentence: (subject) =>
      `If ${subject} dies outside the Abyss, its body dissolves into ichor, and it gains a new body instantly, reviving with all its Hit Points somewhere in the Abyss.`,
  },
  'diabolical-restoration': {
    sentence: (subject) =>
      `If ${subject} dies outside the Nine Hells, its body disappears in sulfurous smoke, and it gains a new body instantly, reviving with all its Hit Points somewhere in the Nine Hells.`,
  },
  'exalted-restoration': {
    sentence: (subject) =>
      `If ${subject} dies outside Mount Celestia, its body disappears, and it gains a new body instantly, reviving with all its Hit Points somewhere in Mount Celestia.`,
  },
  'fiendish-restoration': {
    sentence: (subject) =>
      `If ${subject} dies outside the Nine Hells, its body turns to ichor, and it gains a new body instantly, reviving with all its Hit Points somewhere in the Nine Hells.`,
  },
  wishes: {
    sentence: (subject) =>
      `${capitalSubject(subject)} has a 30 percent chance of knowing the Wish spell. If it knows it, it can cast it only on behalf of a non-genie creature who communicates a wish in a way it can understand. If it casts the spell for the creature, it suffers none of the spell's stress. Once it has cast it three times, it can't do so again for 365 days.`,
  },
  compression: { sentence: () => '' },
  'blood-frenzy': {
    sentence: (subject) =>
      `${capitalSubject(subject)} has Advantage on attack rolls against any creature that doesn't have all its Hit Points.`,
  },
  'bloodied-frenzy': {
    sentence: (subject) =>
      `While Bloodied, ${subject} has Advantage on attack rolls and saving throws.`,
  },
  'beast-of-burden': {
    sentence: (subject) =>
      `${capitalSubject(subject)} counts as one size larger for the purpose of determining its carrying capacity.`,
  },
  jumper: {
    sentence: (subject) =>
      `The jump distance of ${subject} is determined using its Dexterity rather than its Strength.`,
  },
  ephemeral: {
    sentence: (subject) => `${capitalSubject(subject)} can't wear or carry anything.`,
  },
  invisibility: {
    sentence: (subject) => `${capitalSubject(subject)} has the Invisible condition.`,
  },
  'light-sensitivity': { sentence: () => '' },
  'blurred-form': {
    sentence: (subject) =>
      `Attack rolls against ${subject} are made with Disadvantage unless it has the Incapacitated condition.`,
  },
  reactive: {
    sentence: (subject) =>
      `${capitalSubject(subject)} can take one Reaction on every turn of combat.`,
  },
  evasion: {
    sentence: (subject) =>
      `If ${subject} is subjected to an effect that allows it to make a Dexterity saving throw to take only half damage, it instead takes no damage if it succeeds on the save and only half damage if it fails. It can't use this trait if it has the Incapacitated condition.`,
  },
  'speak-with-beasts-and-plants': {
    sentence: (subject) =>
      `${capitalSubject(subject)} can communicate with Beasts and Plants as if they shared a language.`,
  },
  freeze: { sentence: () => '' },
  'acid-absorption': {
    sentence: (subject) =>
      `Whenever ${subject} is subjected to Acid damage, it takes no damage and instead regains a number of Hit Points equal to the Acid damage dealt.`,
  },
  'damage-aura': { sentence: () => '' },
  'grapple-damage': { sentence: () => '' },
  'elemental-form': { sentence: () => '' },
  'death-throes': {
    sentence: (subject) =>
      `${capitalSubject(subject)} explodes when it dies. Dexterity Saving Throw: DC 20, each creature in a 30-foot Emanation originating from ${subject}. Failure: 31 (9d6) Fire damage plus 31 (9d6) Force damage. Success: Half damage. Failure or Success: If it dies outside the Abyss, it gains a new body instantly, reviving with all its Hit Points somewhere in the Abyss.`,
  },
  'difficult-terrain-aura': { sentence: () => '' },
  'aura-of-authority': { sentence: () => '' },
  'fear-aura': { sentence: () => '' },
  'bloodied-fury': { sentence: () => '' },
  'ethereal-sight': { sentence: () => '' },
  mimicry: { sentence: () => '' },
  berserk: { sentence: () => '' },
  'elemental-restoration': { sentence: () => '' },
  stench: { sentence: () => '' },
  'hold-breath': { sentence: () => '' },
  illumination: { sentence: () => '' },
  'water-breathing': { sentence: () => '' },
  'standing-leap': { sentence: () => '' },
  'legendary-resistance': { sentence: () => '' },
  regeneration: { sentence: () => '' },
  swarm: { sentence: () => '' },
} as const satisfies Record<CreatureTraitVocabularyId, CreatureTraitPreset>

export const CONFIGURABLE_CREATURE_TRAIT_PRESET_IDS = [
  'hold-breath',
  'illumination',
  'standing-leap',
  'swarm',
  'regeneration',
  'water-breathing',
  'bloodied-fury',
  'ethereal-sight',
  'mimicry',
  'damage-aura',
  'grapple-damage',
  'elemental-form',
  'amorphous',
  'compression',
  'berserk',
  'elemental-restoration',
  'stench',
  'amphibiousness',
  'difficult-terrain-aura',
  'damage-absorption',
  'running-leap',
  'tunneler',
  'incorporeal-movement',
  'undead-fortitude',
  'freeze',
  'aura-of-authority',
  'fear-aura',
] as const satisfies readonly CreatureTraitVocabularyId[]

const CONFIGURABLE_CREATURE_TRAIT_PRESET_ID_SET = new Set<string>(
  CONFIGURABLE_CREATURE_TRAIT_PRESET_IDS,
)

export function isConfigurableCreatureTraitPreset(presetId: string): boolean {
  return CONFIGURABLE_CREATURE_TRAIT_PRESET_ID_SET.has(presetId)
}

export type CreatureTraitPresetId = keyof typeof CREATURE_TRAIT_PRESET_ENTRIES

export const CREATURE_TRAIT_PRESET_IDS = CREATURE_TRAIT_VOCABULARY_IDS

export function getCreatureTraitPresetSentence(
  presetId: string,
  subject: string,
): string | undefined {
  if (isConfigurableCreatureTraitPreset(presetId)) return undefined
  return CREATURE_TRAIT_PRESET_ENTRIES[presetId as CreatureTraitPresetId]?.sentence(subject)
}
