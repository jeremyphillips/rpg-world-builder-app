import { describe, expect, it } from 'vitest'

import type { FormatCreatureTraitInput } from '../format-creature-trait'

type ExpectNotAssignable<T, U> = T extends U ? never : true

describe('formatCreatureTrait input types', () => {
  it('accepts canonical preset ids and rejects unknown presets', () => {
    const packTactics: FormatCreatureTraitInput = {
      subject: 'the wolf',
      trait: { definitionId: 'pack-tactics' },
    }
    const spiderClimb: FormatCreatureTraitInput = {
      subject: 'the bat',
      trait: { definitionId: 'spider-climb' },
    }

    type UnknownPreset = { subject: string; trait: { definitionId: 'not-a-trait-id' } }
    const unknownPresetBlocked: ExpectNotAssignable<UnknownPreset, FormatCreatureTraitInput> = true

    expect(packTactics.trait.definitionId).toBe('pack-tactics')
    expect(spiderClimb.trait.definitionId).toBe('spider-climb')
    expect(unknownPresetBlocked).toBe(true)
  })
})
