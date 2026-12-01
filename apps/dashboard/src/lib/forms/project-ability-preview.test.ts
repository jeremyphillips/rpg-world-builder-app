import { describe, expect, it } from 'vitest'

import {
  projectAbilityPreviewOptions,
  projectAbilityPreviewTrailing,
} from './project-ability-preview'

describe('projectAbilityPreview', () => {
  const scores = { str: 10, dex: 10, con: 14, int: 16, wis: 12, cha: 10 }

  it('formats save DC trailing', () => {
    expect(
      projectAbilityPreviewTrailing(
        'ability-save-dc',
        {
          abilityScores: scores,
          proficiencyBonus: 3,
          proficient: true,
        },
        'con',
      ),
    ).toEqual({ text: 'DC 13', variant: 'strong' })
  })

  it('formats attack trailing with a zero modifier', () => {
    expect(
      projectAbilityPreviewTrailing(
        'ability-attack',
        {
          abilityScores: scores,
          proficiencyBonus: 3,
          proficient: true,
        },
        'dex',
      ),
    ).toEqual({ text: '+3 to hit', variant: 'strong' })
  })

  it('omits trailing when proficiency bonus is missing while proficiency applies', () => {
    expect(
      projectAbilityPreviewTrailing(
        'ability-save-dc',
        {
          abilityScores: scores,
          proficient: true,
        },
        'con',
      ),
    ).toBeUndefined()
  })

  it('omits trailing when the score is missing', () => {
    expect(
      projectAbilityPreviewTrailing(
        'ability-save-dc',
        {
          abilityScores: { con: undefined },
          proficiencyBonus: 3,
          proficient: true,
        },
        'con',
      ),
    ).toBeUndefined()
  })

  it('resolves when proficiency is false and the bonus is empty', () => {
    expect(
      projectAbilityPreviewTrailing(
        'ability-save-dc',
        {
          abilityScores: scores,
          proficient: false,
        },
        'con',
      ),
    ).toEqual({ text: 'DC 10', variant: 'strong' })
  })

  it('builds grouped attack options', () => {
    const groups = projectAbilityPreviewOptions('ability-attack', {
      abilityScores: scores,
      proficiencyBonus: 3,
      proficient: true,
    })
    expect(groups).toHaveLength(2)
    const common = groups[0]
    if (!common || !('options' in common)) throw new Error('expected group')
    expect(common).toMatchObject({ kind: 'group' })
    expect(common.options[0]).toMatchObject({
      value: 'str',
      trailing: { text: '+3 to hit', variant: 'strong' },
    })
  })
})
