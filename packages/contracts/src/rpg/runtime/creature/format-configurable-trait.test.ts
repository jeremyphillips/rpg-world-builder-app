import { describe, expect, it } from 'vitest'

import { formatConfigurableCreatureTrait } from './format-configurable-trait'
import { formatConfigurableCreatureTraitName } from './format-configurable-trait-name'

const subject = 'the iron golem'

describe('formatConfigurableCreatureTrait', () => {
  it('formats amphibiousness without a submersion interval', () => {
    const result = formatConfigurableCreatureTrait(subject, { preset: 'amphibiousness' })
    expect(result?.name).toBe('Amphibious')
    expect(result?.sentence).toBe('The iron golem can breathe air and water.')
  })

  it('formats limited amphibiousness with an interval', () => {
    const result = formatConfigurableCreatureTrait(subject, {
      preset: 'amphibiousness',
      submersionCount: 4,
      submersionUnit: 'hour',
    })
    expect(result?.name).toBe('Limited Amphibiousness')
    expect(result?.sentence).toContain('once every 4 hours')
  })

  it('formats damage absorption without negation wording', () => {
    const result = formatConfigurableCreatureTrait(subject, {
      preset: 'damage-absorption',
      damageTypeId: 'fire',
    })
    expect(result?.name).toBe('Fire Absorption')
    expect(result?.sentence).toContain('regains a number of Hit Points')
    expect(result?.sentence.toLowerCase()).not.toContain('takes no damage')
  })

  it('formats running leap with configured distances', () => {
    const result = formatConfigurableCreatureTrait(subject, {
      preset: 'running-leap',
      runningStartFeet: 10,
      longJumpFeet: 25,
    })
    expect(result?.sentence).toBe(
      'With a 10-foot running start, the iron golem can Long Jump up to 25 feet.',
    )
  })

  it('respects nameOverride over derived titles', () => {
    const result = formatConfigurableCreatureTrait(subject, {
      preset: 'damage-absorption',
      damageTypeId: 'fire',
      nameOverride: 'Heat Aura',
    })
    expect(result?.name).toBe('Heat Aura')
  })
})

describe('formatConfigurableCreatureTraitName', () => {
  it('omits blank overrides at the formatter boundary', () => {
    expect(
      formatConfigurableCreatureTraitName({
        preset: 'damage-absorption',
        damageTypeId: 'lightning',
        nameOverride: '   ',
      }),
    ).toBe('Lightning Absorption')
  })
})
