import { precedingConditionIdsFromEffects } from '@rpg/contracts'
import { describe, expect, it } from 'vitest'

import {
  normalizeSavingThrowOutcomes,
  shouldShowSaveRepeatSaveAuthoring,
} from '../../../../../lib/forms/mechanics/save-authoring/saving-throw-outcomes'

const constrictOutcomes = [
  {
    result: 'failed-save' as const,
    effects: [
      {
        kind: 'effect-reference' as const,
        effectId: 'constrict-damage',
        amount: 'full' as const,
      },
      { kind: 'note' as const, description: 'The target is Grappled.' },
    ],
  },
]

describe('monster save outcomes', () => {
  it('keeps a dangling reference, an empty repeat shell, and an unreferenced id', () => {
    const dangling = [
      {
        result: 'failed-save' as const,
        effects: [
          { kind: 'effect-reference' as const, effectId: 'missing', amount: 'full' as const },
        ],
        repeatSave: {
          timing: {
            participant: 'target' as const,
            boundary: 'end' as const,
            which: 'next' as const,
          },
          secondFailure: {},
        },
      },
    ]
    expect(normalizeSavingThrowOutcomes(dangling)).toEqual(dangling)
    expect(normalizeSavingThrowOutcomes(constrictOutcomes)).toEqual(constrictOutcomes)
  })

  it('always surfaces repeat save authoring when the host includes repeat mechanics', () => {
    expect(shouldShowSaveRepeatSaveAuthoring()).toBe(true)
  })

  it('collects condition ids for replace-condition options', () => {
    expect(
      precedingConditionIdsFromEffects([
        { kind: 'effect-reference', effectId: 'damage', amount: 'full' },
        { kind: 'condition', conditionId: 'restrained' },
        { kind: 'condition', conditionId: 'restrained' },
      ]),
    ).toEqual(['restrained'])
  })
})
