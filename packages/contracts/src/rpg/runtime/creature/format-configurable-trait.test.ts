import { describe, expect, it } from 'vitest'

import type { AuthoringRollPartial } from '../../primitives/mechanics/parse-authoring-roll'
import type { CreatureTraitFormatRow } from './format-configurable-trait'
import { formatConfigurableCreatureTrait } from './format-configurable-trait'
import { formatConfigurableCreatureTraitName } from './format-configurable-trait-name'

const subject = 'the iron golem'

describe('formatConfigurableCreatureTrait', () => {
  it('formats amphibiousness without a submersion interval', () => {
    const result = formatConfigurableCreatureTrait(subject, { definitionId: 'amphibiousness' })
    expect(result?.name).toBe('Amphibious')
    expect(result?.sentence).toBe('The iron golem can breathe air and water.')
  })

  it('formats limited amphibiousness with an interval', () => {
    const result = formatConfigurableCreatureTrait(subject, {
      definitionId: 'amphibiousness',
      submersionCount: 4,
      submersionUnit: 'hour',
    })
    expect(result?.name).toBe('Limited Amphibiousness')
    expect(result?.sentence).toContain('once every 4 hours')
  })

  it('formats fire damage absorption without negation wording', () => {
    const result = formatConfigurableCreatureTrait(subject, {
      definitionId: 'damage-absorption',
      damageTypeId: 'fire',
    })
    expect(result?.name).toBe('Fire Absorption')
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
    expect(result?.name).toBe('Lightning Absorption')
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
    expect(result?.name).toBe('Acid Absorption')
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
    expect(result?.name).toBe('Homebrew Ray Absorption')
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
    expect(result?.name).toBe('Flexible Form')
    expect(result?.sentence).toBe(
      'The iron golem can move through a space as narrow as 1-inch without expending extra movement to do so.',
    )
  })

  it('formats flexible form at a homebrew feet passage width', () => {
    const result = formatConfigurableCreatureTrait(subject, {
      definitionId: 'flexible-form',
      passageWidth: { value: 6, unit: 'ft' },
    })
    expect(result?.name).toBe('Flexible Form')
    expect(result?.sentence).toBe(
      'The iron golem can move through a space as narrow as 6-foot without expending extra movement to do so.',
    )
  })

  it('keeps amorphous and compression as nameOverride labels on flexible form', () => {
    expect(
      formatConfigurableCreatureTrait(subject, {
        definitionId: 'flexible-form',
        passageWidth: { value: 1, unit: 'in' },
        nameOverride: 'Amorphous',
      })?.name,
    ).toBe('Amorphous')
    expect(
      formatConfigurableCreatureTrait(subject, {
        definitionId: 'flexible-form',
        passageWidth: { value: 1, unit: 'in' },
        nameOverride: 'Compression',
      })?.name,
    ).toBe('Compression')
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

  it('respects nameOverride over derived titles', () => {
    const result = formatConfigurableCreatureTrait(subject, {
      definitionId: 'damage-absorption',
      damageTypeId: 'fire',
      nameOverride: 'Heat Aura',
    })
    expect(result?.name).toBe('Heat Aura')
  })

  it('formats the death burst lead sentence without a save object', () => {
    const result = formatConfigurableCreatureTrait('the mephit', { definitionId: 'death-burst' })
    expect(result?.sentence).toBe('The mephit explodes when it dies.')
  })

  it('formats the death burst lead sentence when the save object is incomplete', () => {
    const result = formatConfigurableCreatureTrait('the mephit', {
      definitionId: 'death-burst',
      save: { effects: [], outcomes: [] },
    } as unknown as CreatureTraitFormatRow)
    expect(result?.sentence).toBe('The mephit explodes when it dies.')
  })

  it('formats a Magmin-style death burst', () => {
    const result = formatConfigurableCreatureTrait('the magmin', {
      definitionId: 'death-burst',
      save: {
        saveAbility: 'dex',
        dc: 11,
        areaOfEffect: { shape: 'emanation', radius: { value: 10, unit: 'ft' } },
        effects: [
          {
            id: 'fire',
            kind: 'damage',
            roll: { dice: { count: 2, faces: 6 } },
            damageType: 'fire',
          },
        ],
        outcomes: [
          {
            result: 'failed-save',
            effects: [{ kind: 'effect-reference', effectId: 'fire', amount: 'full' }],
          },
          {
            result: 'successful-save',
            effects: [{ kind: 'effect-reference', effectId: 'fire', amount: 'half' }],
          },
        ],
      },
    } as unknown as CreatureTraitFormatRow)
    expect(result?.sentence).toBe(
      'The magmin explodes when it dies. Dexterity Saving Throw: DC 11, each creature in a 10-foot Emanation originating from the magmin. Failure: 7 (2d6) Fire damage. Success: Half damage.',
    )
  })

  it('formats a Balor-style death burst with a Failure or Success note', () => {
    const result = formatConfigurableCreatureTrait('the balor', {
      definitionId: 'death-burst',
      nameOverride: 'Death Throes',
      save: {
        saveAbility: 'dex',
        dc: 20,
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
    } as unknown as CreatureTraitFormatRow)
    expect(result?.name).toBe('Death Throes')
    expect(result?.sentence).toContain('31 (9d6) Fire damage plus 31 (9d6) Force damage')
    expect(result?.sentence).toContain('Failure or Success: If it dies outside the Abyss')
  })
})

describe('formatConfigurableCreatureTraitName', () => {
  it('omits blank overrides at the formatter boundary', () => {
    expect(
      formatConfigurableCreatureTraitName({
        definitionId: 'damage-absorption',
        damageTypeId: 'lightning',
        nameOverride: '   ',
      }),
    ).toBe('Lightning Absorption')
  })
})
