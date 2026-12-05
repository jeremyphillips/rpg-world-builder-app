import { describe, expectTypeOf, it } from 'vitest'

import type { z } from 'zod'

import type {
  savingThrowResolutionDraftSchema,
  savingThrowResolutionSchema,
} from '../../envelope/schema'

type SavingThrowResolutionBranded = z.infer<typeof savingThrowResolutionSchema>
type SavingThrowResolutionDraftBranded = z.infer<typeof savingThrowResolutionDraftSchema>

describe('saving throw resolution branded type fixtures', () => {
  it('rejects unbranded reconstruction at compile time', () => {
    const unbranded = {
      selectionMode: 'self' as const,
      method: {
        kind: 'saving-throw' as const,
        ability: 'dex' as const,
        dcSource: { kind: 'fixed' as const, dc: 11 },
      },
      effects: [],
      outcomes: [{ result: 'failed-save' as const, effects: [] }],
    }
    expectTypeOf(unbranded).not.toMatchTypeOf<SavingThrowResolutionBranded>()

    const unbrandedDraft = { ...unbranded, outcomes: [] }
    expectTypeOf(unbrandedDraft).not.toMatchTypeOf<SavingThrowResolutionDraftBranded>()
  })
})
