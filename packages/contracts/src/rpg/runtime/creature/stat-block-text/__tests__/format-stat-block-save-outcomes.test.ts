import type {
  ResolutionEffect,
  ResolutionEffectId,
  ResolutionOutcome,
} from '../../../../content/lib/resolution/envelope/schema'
import { describe, expect, it } from 'vitest'

import { statBlockSaveOutcomeEffectClauses } from '../format-stat-block-save-outcomes'

describe('statBlockSaveOutcomeEffectClauses', () => {
  it('skips damage references while the definition has no damage type', () => {
    const effects = [
      {
        id: 'draft-damage',
        kind: 'damage',
        roll: { dice: { count: 1, faces: 6 } },
      },
    ] as ResolutionEffect[]
    const outcomes: ResolutionOutcome['effects'] = [
      { kind: 'effect-reference', effectId: 'draft-damage' as ResolutionEffectId, amount: 'full' },
      { kind: 'note', description: 'The target is Grappled.' },
    ]

    expect(statBlockSaveOutcomeEffectClauses(outcomes, effects)).toEqual([
      'The target is Grappled.',
    ])
  })
})
