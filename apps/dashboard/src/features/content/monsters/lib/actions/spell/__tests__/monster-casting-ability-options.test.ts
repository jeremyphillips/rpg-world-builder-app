import { describe, expect, it } from 'vitest'

import { abilityReferenceSelectOptions } from '../../../../../lib/forms/mechanics/save-authoring/ability-reference/ability-reference-select-options'
import type { MonsterFormValues } from '../../../form/monster-form-values'

function baseValues(overrides?: Partial<MonsterFormValues>): MonsterFormValues {
  return {
    name: 'Mage',
    challengeRating: '5',
    abilityScores: { str: 10, dex: 10, con: 10, int: 16, wis: 12, cha: 10 },
    actions: [
      {
        id: 'spellcasting',
        kind: 'spell',
        name: 'Spellcasting',
        castingAbility: { kind: 'ability', ability: 'int' },
        spells: [],
      },
    ],
    bonusActions: [],
    reactions: [],
    ...overrides,
  } as MonsterFormValues
}

describe('abilityReferenceSelectOptions', () => {
  it('groups save-dc abilities and shares spellcasting profiles', () => {
    const options = abilityReferenceSelectOptions({
      layout: 'save-dc',
      policy: 'ability-save-dc',
      referencePolicy: 'ability-and-shared-casting',
      facts: { abilityScores: baseValues().abilityScores, proficiencyBonus: 3, proficient: true },
      formValues: baseValues(),
      currentActionId: 'step',
    })
    const share = options.find((group) => 'label' in group && group.label.includes('another'))
    expect(share).toBeDefined()
  })

  it('omits shared casting groups when referencePolicy is ability-only', () => {
    const options = abilityReferenceSelectOptions({
      layout: 'save-dc',
      policy: 'ability-save-dc',
      referencePolicy: 'ability-only',
      facts: { abilityScores: baseValues().abilityScores, proficiencyBonus: 3, proficient: true },
      formValues: baseValues(),
      currentActionId: 'step',
    })
    const share = options.find((group) => 'label' in group && group.label.includes('another'))
    expect(share).toBeUndefined()
  })

  it('omits share group when no other profiles exist', () => {
    const values = baseValues({
      actions: [
        {
          id: 'bolt',
          kind: 'spell',
          name: 'Arcane Burst',
          castingAbility: { kind: 'ability', ability: 'int' },
          spells: [],
        },
      ],
    })
    const options = abilityReferenceSelectOptions({
      layout: 'attack-bonus',
      policy: 'ability-attack',
      facts: { abilityScores: values.abilityScores, proficiencyBonus: 3, proficient: true },
      formValues: values,
      currentActionId: 'bolt',
    })
    const share = options.find((group) => 'label' in group && group.label.includes('another'))
    expect(share).toBeUndefined()
  })
})
