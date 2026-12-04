import { describe, expect, it } from 'vitest'

import {
  CREATURE_TRAIT_PRESET_IDS,
  getCreatureTraitPresetSentence,
  isConfigurableCreatureTraitPreset,
} from '../../content/creature/trait-presets/trait-presets'
import { formatMonsterStatBlockSubject } from '../monster/spell-entry-presentation'
import {
  CREATURE_TRAIT_VOCABULARY_ENTRIES,
  CREATURE_TRAIT_VOCABULARY_IDS,
} from '../../vocab/creature/trait-vocabulary'
import { formatCreatureTrait } from './format-creature-trait'

const APPROVED_DESCRIPTIONS = {
  amphibiousness: 'Breathe air and water, with an optional submersion requirement.',
  'ice-walk': 'Climb ice and snow at no extra cost.',
  agile: 'Leave reach without Opportunity Attacks.',
  'flexible-form': 'Moves through narrow spaces without expending extra movement to do so.',
  'earth-glide': 'Burrows through unworked earth and stone.',
  flyby: 'Fly out of reach without Opportunity Attacks.',
  'incorporeal-movement': 'Passes through creatures and objects.',
  'running-leap': 'Extend a Long Jump after a running start.',
  'spider-climb': 'Climbs walls and ceilings without checks.',
  tunneler: 'Burrow through rock and leave a tunnel.',
  'web-walker': 'Ignore webs and sense creatures on them.',
  'damage-absorption':
    'Regain Hit Points when subjected to a selected damage type, optionally negating the damage.',
  'magic-resistance': 'Advantage on saves against magic.',
  'pack-tactics': 'Gain Advantage on attacks near allies.',
  'siege-monster': 'Double damage to objects and structures.',
  'undead-fortitude': 'A CON save can leave it at 1 HP.',
  'immutable-form': 'Cannot shape-shift.',
  abduct: 'Moves grappled creatures at no extra cost.',
  'divine-awareness': 'Detect spoken lies.',
  inscrutable: 'Block remote observation; Insight checks have Disadvantage.',
  'demonic-restoration': 'Reforms instantly in the Abyss.',
  'diabolical-restoration': 'Reforms instantly in the Nine Hells.',
  'exalted-restoration': 'Reforms instantly in Mount Celestia.',
  'fiendish-restoration': 'Reforms instantly in the Nine Hells.',
  wishes: 'May know Wish and cast it for others.',
  'blood-frenzy': 'Gain Advantage on attacks against wounded foes.',
  'bloodied-frenzy': 'Advantage on attacks and saves while Bloodied.',
  'beast-of-burden': 'Carries as if one size larger.',
  jumper: 'Use DEX to determine jump distance.',
  ephemeral: 'Cannot wear or carry anything.',
  invisibility: 'Remain Invisible.',
  'light-sensitivity': 'Impose Disadvantage on selected rolls under specified light exposure.',
  'blurred-form': 'Impose Disadvantage on incoming attacks.',
  reactive: 'One Reaction on every turn.',
  evasion: 'Take no damage on a successful halving DEX save.',
  'speak-with-beasts-and-plants': 'Talk with Beasts and Plants.',
  freeze: 'Cold damage temporarily reduces Speed.',
  'damage-aura': 'Deal damage to nearby creatures at a specified time.',
  'grapple-damage': 'Deal damage to creatures involved in grappling.',
  'elemental-form': 'Move through narrow spaces and occupy the spaces of other creatures.',
  'death-burst': 'Produce a damaging effect when the creature dies.',
  'difficult-terrain-aura': 'Make nearby ground Difficult Terrain.',
  'aura-of-authority': 'Grant Advantage to itself and nearby allies.',
  'fear-aura': 'Frighten enemies that start nearby.',
  'bloodied-fury': 'Advantage on attacks while Bloodied.',
  'ethereal-sight': 'Sees into the Ethereal Plane.',
  mimicry: 'Copies sounds; Insight reveals imitations.',
  berserk: 'May lose control when Bloodied.',
  'elemental-restoration': 'Returns to its home plane days later.',
  stench: 'Apply the Poisoned condition to creatures that start nearby.',
} as const

describe('formatCreatureTrait', () => {
  it('does not format pack tactics from the preset path', () => {
    const subject = formatMonsterStatBlockSubject('Hell Hound')
    expect(
      formatCreatureTrait({ subject, trait: { definitionId: 'pack-tactics' } }),
    ).toBeUndefined()
  })

  it('keeps the majority attack-roll and opportunity-attack wording', () => {
    expect(
      formatCreatureTrait({
        trait: { definitionId: 'flyby' },
        subject: formatMonsterStatBlockSubject('Owl'),
      })?.sentence,
    ).toContain('an Opportunity Attack')
    expect(
      formatCreatureTrait({
        trait: { definitionId: 'agile' },
        subject: formatMonsterStatBlockSubject('Rat'),
      })?.sentence,
    ).toContain('an Opportunity Attack')
  })

  it('keeps the wave 1 fixture sentences', () => {
    const subject = formatMonsterStatBlockSubject('Djinni')
    expect(formatCreatureTrait({ subject, trait: { definitionId: 'wishes' } })?.sentence).toBe(
      "The djinni has a 30 percent chance of knowing the Wish spell. If it knows it, it can cast it only on behalf of a non-genie creature who communicates a wish in a way it can understand. If it casts the spell for the creature, it suffers none of the spell's stress. Once it has cast it three times, it can't do so again for 365 days.",
    )
    expect(
      formatCreatureTrait({
        subject: formatMonsterStatBlockSubject('Balor'),
        trait: {
          definitionId: 'death-burst',
          nameOverride: 'Death Throes',
          resolution: {
            selectionMode: 'self',
            method: {
              kind: 'saving-throw',
              ability: 'dex',
              dcSource: { kind: 'fixed', dc: 20 },
            },
            areaOfEffect: { shape: 'emanation', radius: { value: 30, unit: 'ft' } },
            effects: [
              {
                id: 'fire',
                kind: 'damage',
                roll: { dice: { count: 9, faces: 6 } },
                damageType: 'fire',
              },
              {
                id: 'force',
                kind: 'damage',
                roll: { dice: { count: 9, faces: 6 } },
                damageType: 'force',
              },
            ],
            outcomes: [
              {
                result: 'failed-save',
                effects: [
                  { kind: 'effect-reference', effectId: 'fire', amount: 'full' },
                  { kind: 'effect-reference', effectId: 'force', amount: 'full' },
                ],
              },
              {
                result: 'successful-save',
                effects: [
                  { kind: 'effect-reference', effectId: 'fire', amount: 'half' },
                  { kind: 'effect-reference', effectId: 'force', amount: 'half' },
                ],
              },
              {
                result: 'failed-or-successful-save',
                effects: [
                  {
                    kind: 'note',
                    description:
                      'If it dies outside the Abyss, it gains a new body instantly, reviving with all its Hit Points somewhere in the Abyss.',
                  },
                ],
              },
            ],
          },
        } as unknown as Parameters<typeof formatCreatureTrait>[0]['trait'],
      })?.sentence,
    ).toContain('31 (9d6) Fire damage plus 31 (9d6) Force damage')
    expect(
      formatCreatureTrait({
        subject: formatMonsterStatBlockSubject('Gibbering Mouther'),
        trait: { definitionId: 'difficult-terrain-aura', emanationFeet: 10 },
      })?.sentence,
    ).toContain('Difficult Terrain')
    expect(
      formatCreatureTrait({
        subject: formatMonsterStatBlockSubject('Cat'),
        trait: { definitionId: 'jumper' },
      })?.sentence,
    ).toBe(
      'The jump distance of the cat is determined using its Dexterity rather than its Strength.',
    )
    expect(
      formatCreatureTrait({
        subject: formatMonsterStatBlockSubject('Pit Fiend'),
        trait: {
          definitionId: 'fear-aura',
          emanationFeet: 20,
          method: {
            kind: 'saving-throw',
            ability: 'wis',
            dcSource: { kind: 'fixed', dc: 21 },
          },
        },
      })?.sentence,
    ).toContain("this creature's aura for 24 hours")
  })

  it('formats spider climb unconditionally without movement context', () => {
    const subject = formatMonsterStatBlockSubject('Swarm of Insects')
    expect(
      formatCreatureTrait({ subject, trait: { definitionId: 'spider-climb' } })?.sentence,
    ).toBe(
      'The swarm of insects can climb difficult surfaces, including along ceilings, without needing to make an ability check.',
    )
  })

  it('formats every fixed preset from the subject helper', () => {
    const subjects = [
      formatMonsterStatBlockSubject('Hell Hound'),
      formatMonsterStatBlockSubject('Kobold Warrior'),
      formatMonsterStatBlockSubject('Pit Fiend'),
      formatMonsterStatBlockSubject('Ogre Zombie'),
    ]
    expect(CREATURE_TRAIT_PRESET_IDS).toEqual(CREATURE_TRAIT_VOCABULARY_IDS)
    for (const presetId of CREATURE_TRAIT_PRESET_IDS) {
      if (isConfigurableCreatureTraitPreset(presetId)) continue
      const sampleSentence = getCreatureTraitPresetSentence(presetId, subjects[0]!)
      if (sampleSentence === undefined || sampleSentence === '') continue
      for (const subject of subjects) {
        const formatted = formatCreatureTrait({ subject, trait: { definitionId: presetId } })
        expect(formatted?.sentence).toBeTruthy()
        expect(
          formatted?.sentence.startsWith('The ') || formatted?.sentence.includes(subject),
        ).toBe(true)
        expect(formatted?.sentence).not.toContain('The the ')
        expect(formatted?.sentence).not.toContain(`${subject}'s`)
      }
    }
  })

  it('keeps the approved discovery descriptions on the vocabulary', () => {
    for (const [id, description] of Object.entries(APPROVED_DESCRIPTIONS)) {
      expect(
        CREATURE_TRAIT_VOCABULARY_ENTRIES[id as keyof typeof APPROVED_DESCRIPTIONS].description,
      ).toBe(description)
    }
    expect(CREATURE_TRAIT_VOCABULARY_ENTRIES['standing-leap'].description).toBe(
      'Jump without a running start.',
    )
    expect(CREATURE_TRAIT_VOCABULARY_ENTRIES.swarm.description).toBe(
      'Occupy spaces and pass through tiny gaps.',
    )
    expect(CREATURE_TRAIT_VOCABULARY_ENTRIES.regeneration.description).toBe(
      'Regain Hit Points at the start of its turn.',
    )
    expect(CREATURE_TRAIT_VOCABULARY_ENTRIES.regeneration.label).toBe('Regeneration')
  })

  it('formats configurable presets from the subject without a doubled article', () => {
    const subject = formatMonsterStatBlockSubject('Hell Hound')
    expect(
      formatCreatureTrait({
        subject,
        trait: { definitionId: 'hold-breath', count: 60, unit: 'minute' },
      })?.sentence,
    ).toBe('The hell hound can hold its breath for 1 hour.')
    expect(
      formatCreatureTrait({
        subject,
        trait: { definitionId: 'illumination', radius: 20 },
      })?.sentence,
    ).toBe(
      'The hell hound sheds Bright Light in a 20-foot radius and Dim Light for an additional 20 feet.',
    )
    expect(
      formatCreatureTrait({
        subject,
        trait: { definitionId: 'standing-leap', longJump: 15 },
      })?.sentence,
    ).toBe(
      'With or without a running start, the hell hound can Long Jump up to 15 feet and High Jump up to 7.5 feet.',
    )
    expect(
      formatCreatureTrait({ subject, trait: { definitionId: 'swarm', noun: 'bat' } })?.sentence,
    ).toBe(
      "The hell hound can occupy another creature's space and vice versa, and it can move through any opening large enough for a Tiny bat. It can't regain Hit Points or gain Temporary Hit Points.",
    )
    expect(
      formatCreatureTrait({ subject, trait: { definitionId: 'regeneration', hitPoints: 10 } })
        ?.sentence,
    ).toBe(
      'The hell hound regains 10 Hit Points at the start of each of its turns if it has at least 1 Hit Point.',
    )
    expect(
      formatCreatureTrait({
        subject: formatMonsterStatBlockSubject('Troll'),
        trait: {
          definitionId: 'regeneration',
          hitPoints: 15,
          regeneratesAtZeroHp: true,
          interruptedByDamageTypes: ['acid', 'fire'],
        },
      }),
    ).toEqual({
      sentence:
        "The troll regains 15 Hit Points at the start of each of its turns. If the troll takes Acid or Fire damage, this trait doesn't function on the troll's next turn. The troll dies only if it starts its turn with 0 Hit Points and doesn't regenerate.",
    })
    expect(
      formatCreatureTrait({
        subject: formatMonsterStatBlockSubject('Troll'),
        trait: {
          definitionId: 'regeneration',
          hitPoints: 15,
          regeneratesAtZeroHp: true,
          interruptedByDamageTypes: [],
        },
      })?.sentence,
    ).toBe(
      "The troll regains 15 Hit Points at the start of each of its turns. The troll dies only if it starts its turn with 0 Hit Points and doesn't regenerate.",
    )
    expect(
      formatCreatureTrait({
        subject,
        trait: {
          definitionId: 'regeneration',
          hitPoints: 10,
          regeneratesAtZeroHp: false,
          interruptedByDamageTypes: ['cold'],
        },
      })?.sentence,
    ).toBe(
      "The hell hound regains 10 Hit Points at the start of each of its turns if it has at least 1 Hit Point. If the hell hound takes Cold damage, this trait doesn't function on the hell hound's next turn.",
    )
    expect(
      formatCreatureTrait({
        subject,
        trait: {
          definitionId: 'regeneration',
          hitPoints: 5,
          regeneratesAtZeroHp: true,
          interruptedByDamageTypes: ['acid', 'cold', 'fire'],
        },
      })?.sentence,
    ).toBe(
      "The hell hound regains 5 Hit Points at the start of each of its turns. If the hell hound takes Acid, Cold, or Fire damage, this trait doesn't function on the hell hound's next turn. The hell hound dies only if it starts its turn with 0 Hit Points and doesn't regenerate.",
    )
    expect(
      formatCreatureTrait({
        subject,
        trait: { definitionId: 'regeneration', regeneratesAtZeroHp: true },
      }),
    ).toBeUndefined()
    expect(formatCreatureTrait({ subject, trait: { definitionId: 'swarm' } })).toBeUndefined()
    expect(
      formatCreatureTrait({
        subject: formatMonsterStatBlockSubject('Giant Octopus'),
        trait: {
          definitionId: 'water-breathing',
          outsideWaterBreathAmount: 1,
          outsideWaterBreathUnit: 'hour',
        },
      })?.sentence,
    ).toBe(
      'The giant octopus can breathe only underwater. It can hold its breath for 1 hour outside water.',
    )
    expect(
      formatCreatureTrait({
        subject: formatMonsterStatBlockSubject('Hunter Shark'),
        trait: { definitionId: 'water-breathing', outsideWaterBreathAmount: 1 },
      })?.sentence,
    ).toBe('The hunter shark can breathe only underwater.')
    const boar = formatMonsterStatBlockSubject('Boar')
    expect(
      formatCreatureTrait({
        subject: boar,
        trait: { definitionId: 'bloodied-fury', attackScope: 'any' },
      })?.sentence,
    ).toBe('While Bloodied, the boar has Advantage on attack rolls.')
    expect(
      formatCreatureTrait({
        subject: formatMonsterStatBlockSubject('Giant Boar'),
        trait: { definitionId: 'bloodied-fury', attackScope: 'melee' },
      })?.sentence,
    ).toBe('While Bloodied, the giant boar has Advantage on melee attack rolls.')
    expect(
      formatCreatureTrait({ subject: boar, trait: { definitionId: 'ethereal-sight' } }),
    ).toBeUndefined()
    expect(
      formatCreatureTrait({
        subject: formatMonsterStatBlockSubject('Phase Spider'),
        trait: { definitionId: 'ethereal-sight', direction: 'both', sightRangeFeet: 60 },
      })?.sentence,
    ).toBe(
      'The phase spider can see 60 feet into the Ethereal Plane while on the Material Plane and vice versa.',
    )
    expect(
      formatCreatureTrait({
        subject: formatMonsterStatBlockSubject('Green Hag'),
        trait: { definitionId: 'mimicry', sounds: 'animal-and-humanoid', insightDc: 14 },
      })?.sentence,
    ).toContain('only with a successful DC 14 Wisdom (Insight) check')
    expect(
      formatCreatureTrait({
        subject: formatMonsterStatBlockSubject('Raven'),
        trait: { definitionId: 'mimicry', sounds: 'simple-heard', insightDc: 10 },
      })?.sentence,
    ).toContain('such as a whisper or chitter')
    expect(
      formatCreatureTrait({
        subject: formatMonsterStatBlockSubject('Invisible Stalker'),
        trait: {
          definitionId: 'elemental-form',
          occupiedSpace: 'enemy',
          passageWidth: { value: 1, unit: 'in' },
        },
      })?.sentence,
    ).toContain("an enemy's space")
    expect(
      formatCreatureTrait({
        subject: formatMonsterStatBlockSubject('Flesh Golem'),
        trait: {
          definitionId: 'berserk',
          canBeCalmed: true,
          triggerDieFaces: 6,
          triggerOn: 6,
          creatorDistanceFeet: 60,
          persuasionDc: 15,
        },
      })?.sentence,
    ).toContain('DC 15 Charisma (Persuasion)')
    expect(
      formatCreatureTrait({
        subject: formatMonsterStatBlockSubject('Efreeti'),
        trait: { definitionId: 'elemental-restoration', element: 'fire' },
      })?.sentence,
    ).toContain('dissolves into ash')
    expect(
      formatCreatureTrait({
        subject: formatMonsterStatBlockSubject('Ghast'),
        trait: {
          definitionId: 'stench',
          method: {
            kind: 'saving-throw',
            ability: 'con',
            dcSource: { kind: 'fixed', dc: 10 },
          },
          radius: 5,
          successImmunity: true,
        },
      })?.sentence,
    ).toContain("this creature's Stench for 24 hours")
    expect(
      formatCreatureTrait({
        subject: boar,
        trait: {
          definitionId: 'stench',
          method: {
            kind: 'saving-throw',
            ability: 'con',
            dcSource: { kind: 'fixed', dc: 10 },
          },
        },
      }),
    ).toBeUndefined()
  })
})
