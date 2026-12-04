import { describe, expect, it } from 'vitest'

import type { AuthoringRollPartial } from '../../primitives/mechanics/parse-authoring-roll'
import type { EffectResolution } from '../../content/lib/resolution/envelope/schema'
import type { CreatureTraitFormatRow } from './format-configurable-trait'
import { formatConfigurableCreatureTrait } from './format-configurable-trait'

const subject = 'the iron golem'

function deathBurstEnvelopeSave(
  dc: number,
  areaFeet: number,
  effects: unknown,
  outcomes: unknown,
  extras?: Pick<NonNullable<CreatureTraitFormatRow['resolution']>, 'occupantRequirements'>,
): NonNullable<CreatureTraitFormatRow['resolution']> {
  return {
    selectionMode: 'self' as const,
    method: {
      kind: 'saving-throw' as const,
      ability: 'dex' as const,
      dcSource: { kind: 'fixed' as const, dc },
    },
    areaOfEffect: {
      shape: 'emanation' as const,
      radius: { value: areaFeet, unit: 'ft' as const },
    },
    effects,
    outcomes,
    ...extras,
  } as NonNullable<CreatureTraitFormatRow['resolution']>
}

describe('formatConfigurableCreatureTrait', () => {
  it('formats amphibiousness without a submersion interval', () => {
    const result = formatConfigurableCreatureTrait(subject, { definitionId: 'amphibiousness' })
    expect(result?.sentence).toBe('The iron golem can breathe air and water.')
  })

  it('formats limited amphibiousness with an interval', () => {
    const result = formatConfigurableCreatureTrait(subject, {
      definitionId: 'amphibiousness',
      submersionCount: 4,
      submersionUnit: 'hour',
    })
    expect(result?.sentence).toContain('once every 4 hours')
  })

  it('formats fire damage absorption without negation wording', () => {
    const result = formatConfigurableCreatureTrait(subject, {
      definitionId: 'damage-absorption',
      damageTypeId: 'fire',
    })
    expect(result?.sentence).toBe(
      'Whenever the iron golem is subjected to Fire damage, it regains a number of Hit Points equal to the Fire damage dealt.',
    )
    expect(result?.sentence.toLowerCase()).not.toContain('takes no damage')
  })

  it('formats lightning damage absorption without negation wording', () => {
    const result = formatConfigurableCreatureTrait(subject, {
      definitionId: 'damage-absorption',
      damageTypeId: 'lightning',
    })
    expect(result?.sentence).toBe(
      'Whenever the iron golem is subjected to Lightning damage, it regains a number of Hit Points equal to the Lightning damage dealt.',
    )
  })

  it('formats acid damage absorption with negation wording', () => {
    const result = formatConfigurableCreatureTrait(subject, {
      definitionId: 'damage-absorption',
      damageTypeId: 'acid',
      negateTriggeringDamage: true,
    })
    expect(result?.sentence).toBe(
      'Whenever the iron golem is subjected to Acid damage, it takes no damage and instead regains a number of Hit Points equal to the Acid damage dealt.',
    )
  })

  it('formats a homebrew damage type with negation wording', () => {
    const result = formatConfigurableCreatureTrait(subject, {
      definitionId: 'damage-absorption',
      damageTypeId: 'homebrew-ray',
      negateTriggeringDamage: true,
    })
    expect(result?.sentence).toBe(
      'Whenever the iron golem is subjected to Homebrew Ray damage, it takes no damage and instead regains a number of Hit Points equal to the Homebrew Ray damage dealt.',
    )
  })

  it('formats running leap with configured distances', () => {
    const result = formatConfigurableCreatureTrait(subject, {
      definitionId: 'running-leap',
      runningStartFeet: 10,
      longJumpFeet: 25,
    })
    expect(result?.sentence).toBe(
      'With a 10-foot running start, the iron golem can Long Jump up to 25 feet.',
    )
  })

  it('formats flexible form at the default 1-inch passage width', () => {
    const result = formatConfigurableCreatureTrait(subject, {
      definitionId: 'flexible-form',
      passageWidth: { value: 1, unit: 'in' },
    })
    expect(result?.sentence).toBe(
      'The iron golem can move through a space as narrow as 1-inch without expending extra movement to do so.',
    )
  })

  it('formats flexible form at a homebrew feet passage width', () => {
    const result = formatConfigurableCreatureTrait(subject, {
      definitionId: 'flexible-form',
      passageWidth: { value: 6, unit: 'ft' },
    })
    expect(result?.sentence).toBe(
      'The iron golem can move through a space as narrow as 6-foot without expending extra movement to do so.',
    )
  })

  it('omits grapple damage prose when the damage roll is partial', () => {
    expect(
      formatConfigurableCreatureTrait(subject, {
        definitionId: 'grapple-damage',
        relationships: ['grappling'],
        damageTypeId: 'fire',
        damageRoll: { dice: { count: 2 } } satisfies AuthoringRollPartial,
      }),
    ).toBeUndefined()
  })

  it('formats grapple damage when the damage roll is complete', () => {
    const result = formatConfigurableCreatureTrait(subject, {
      definitionId: 'grapple-damage',
      relationships: ['grappling'],
      damageTypeId: 'fire',
      damageRoll: { dice: { count: 1, faces: 6 } },
    })
    expect(result?.sentence).toContain('(1d6)')
    expect(result?.sentence).toContain('Fire damage')
  })

  it('omits damage aura prose when the damage roll is partial', () => {
    expect(
      formatConfigurableCreatureTrait(subject, {
        definitionId: 'damage-aura',
        emanationFeet: 10,
        timing: 'start',
        affected: 'each',
        damageTypeId: 'fire',
        damageRoll: { dice: { count: 2 } } satisfies AuthoringRollPartial,
      }),
    ).toBeUndefined()
  })

  it('formats the death burst lead sentence without a save object', () => {
    const result = formatConfigurableCreatureTrait('the mephit', { definitionId: 'death-burst' })
    expect(result?.sentence).toBe('The mephit explodes when it dies.')
  })

  it('formats the death burst lead sentence when the save object is incomplete', () => {
    const result = formatConfigurableCreatureTrait('the mephit', {
      definitionId: 'death-burst',
      resolution: { effects: [], outcomes: [] },
    } as unknown as CreatureTraitFormatRow)
    expect(result?.sentence).toBe('The mephit explodes when it dies.')
  })

  it('formats death burst occupant restrictions when present', () => {
    const result = formatConfigurableCreatureTrait('the balor', {
      definitionId: 'death-burst',
      resolution: deathBurstEnvelopeSave(
        20,
        30,
        [
          {
            id: 'fire',
            kind: 'damage',
            roll: { dice: { count: 9, faces: 6 } },
            damageType: 'fire',
          },
        ] as unknown as EffectResolution['effects'],
        [
          {
            result: 'failed-save',
            effects: [{ kind: 'effect-reference', effectId: 'fire', amount: 'full' }],
          },
          {
            result: 'successful-save',
            effects: [{ kind: 'effect-reference', effectId: 'fire', amount: 'half' }],
          },
        ],
        { occupantRequirements: [{ kind: 'creature-type', mode: 'exclude', ids: ['undead'] }] },
      ),
    })
    expect(result?.sentence).toContain("creature that isn't an Undead")
    expect(result?.sentence).toContain('originating from the balor')
  })

  it('formats a Magmin-style death burst', () => {
    const result = formatConfigurableCreatureTrait('the magmin', {
      definitionId: 'death-burst',
      resolution: deathBurstEnvelopeSave(
        11,
        10,
        [
          {
            id: 'fire',
            kind: 'damage',
            roll: { dice: { count: 2, faces: 6 } },
            damageType: 'fire',
          },
        ] as unknown as EffectResolution['effects'],
        [
          {
            result: 'failed-save',
            effects: [{ kind: 'effect-reference', effectId: 'fire', amount: 'full' }],
          },
          {
            result: 'successful-save',
            effects: [{ kind: 'effect-reference', effectId: 'fire', amount: 'half' }],
          },
        ],
      ),
    })
    expect(result?.sentence).toBe(
      'The magmin explodes when it dies. Dexterity Saving Throw: DC 11, each creature in a 10-foot Emanation originating from the magmin. Failure: 7 (2d6) Fire damage. Success: Half damage.',
    )
  })

  it('formats a Balor-style death burst with a Failure or Success note', () => {
    const result = formatConfigurableCreatureTrait('the balor', {
      definitionId: 'death-burst',
      nameOverride: 'Death Throes',
      resolution: deathBurstEnvelopeSave(
        20,
        30,
        [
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
        ] as unknown as EffectResolution['effects'],
        [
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
      ),
    })
    expect(result?.sentence).toContain('31 (9d6) Fire damage plus 31 (9d6) Force damage')
    expect(result?.sentence).toContain('Failure or Success: If it dies outside the Abyss')
  })

  it('formats fear aura with method-derived wisdom DC', () => {
    const result = formatConfigurableCreatureTrait(subject, {
      definitionId: 'fear-aura',
      emanationFeet: 20,
      method: {
        kind: 'saving-throw',
        ability: 'wis',
        dcSource: { kind: 'fixed', dc: 21 },
      },
    })
    expect(result?.sentence).toBe(
      "The iron golem emanates an aura in a 20-foot Emanation while it doesn't have the Incapacitated condition. Wisdom Saving Throw: DC 21, any enemy that starts its turn in the aura. Failure: The target has the Frightened condition until the start of its next turn. Success: The target is immune to this creature's aura for 24 hours.",
    )
  })

  it('formats stench with and without success immunity', () => {
    const withImmunity = formatConfigurableCreatureTrait(subject, {
      definitionId: 'stench',
      radius: 5,
      successImmunity: true,
      method: {
        kind: 'saving-throw',
        ability: 'con',
        dcSource: { kind: 'fixed', dc: 10 },
      },
    })
    expect(withImmunity?.sentence).toBe(
      "Constitution Saving Throw: DC 10, any creature that starts its turn in a 5-foot Emanation originating from the iron golem. Failure: The target has the Poisoned condition until the start of its next turn. Success: The target is immune to this creature's Stench for 24 hours.",
    )

    const withoutImmunity = formatConfigurableCreatureTrait(subject, {
      definitionId: 'stench',
      radius: 5,
      successImmunity: false,
      method: {
        kind: 'saving-throw',
        ability: 'con',
        dcSource: { kind: 'fixed', dc: 10 },
      },
    })
    expect(withoutImmunity?.sentence).toBe(
      'Constitution Saving Throw: DC 10, any creature that starts its turn in a 5-foot Emanation originating from the iron golem. Failure: The target has the Poisoned condition until the start of its next turn.',
    )
  })

  it('resolves stench DC from a shared spellcasting profile when sections are provided', () => {
    const stenchTrait = {
      definitionId: 'stench',
      radius: 5,
      method: {
        kind: 'saving-throw',
        ability: 'con',
        dcSource: {
          kind: 'ability',
          reference: { kind: 'shared', entryId: 'spellcasting' },
          proficient: true,
        },
      },
    } as CreatureTraitFormatRow

    const withoutSections = formatConfigurableCreatureTrait(subject, stenchTrait)
    expect(withoutSections).toBeUndefined()

    const withSections = formatConfigurableCreatureTrait(subject, stenchTrait, {
      abilityScores: { int: 16 },
      proficiencyBonus: 4,
      spellcastingSections: {
        actions: [
          {
            id: 'spellcasting',
            kind: 'spell',
            name: 'Spellcasting',
            castingAbility: { kind: 'ability', ability: 'int' },
          },
        ],
      },
    })
    expect(withSections?.sentence).toContain('Constitution Saving Throw: DC 15,')
  })
})
