import { resolutionOutcomeEffectSchema } from '../../../../content/lib/resolution/envelope/resolution-outcome-effect'
import { resolutionEffectSchema } from '../../../../content/lib/resolution/envelope/schema'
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

  it('renders ordered condition, note, and linked damage without printing unapplied damage', () => {
    const effects = resolutionEffectSchema.array().parse([
      {
        id: 'damage',
        kind: 'damage',
        roll: { dice: { count: 1, faces: 6 } },
        damageType: 'fire',
      },
      {
        id: 'unapplied',
        kind: 'damage',
        roll: { dice: { count: 1, faces: 6 } },
        damageType: 'cold',
      },
    ])
    const rows = resolutionOutcomeEffectSchema.array().parse([
      { kind: 'effect-reference', effectId: 'damage', amount: 'full' },
      {
        kind: 'condition',
        conditionId: 'frightened',
        description: 'while it can see the creature',
      },
      { kind: 'note', description: 'The target can move away' },
      { kind: 'effect-reference', effectId: 'unapplied', amount: 'none' },
    ])

    expect(statBlockSaveOutcomeEffectClauses(rows, effects)).toEqual([
      '3 (1d6) Fire damage.',
      'The target has the Frightened condition while it can see the creature.',
      'The target can move away.',
    ])
  })
})
