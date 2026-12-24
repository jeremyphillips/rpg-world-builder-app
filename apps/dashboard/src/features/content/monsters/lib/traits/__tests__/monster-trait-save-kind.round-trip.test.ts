import { describe, expect, it } from 'vitest'

import { hydrateMonsterTraitFormRow } from '../monster-trait-form-hydration'

describe('monster kind:save trait hydration', () => {
  it('rehydrates a published save trait row for editing', () => {
    const published = {
      id: 'glare',
      kind: 'save' as const,
      name: 'Stone Glare',
      resolution: {
        selectionMode: 'targets' as const,
        target: { count: 1, kind: 'creature' as const, proximity: { kind: 'reach' as const } },
        method: {
          kind: 'saving-throw' as const,
          ability: 'con' as const,
          dcSource: { kind: 'fixed' as const, dc: 13 },
        },
        effects: [],
        outcomes: [
          { result: 'failed-save' as const, effects: [] },
          { result: 'successful-save' as const, effects: [] },
        ],
      },
    }

    const hydrated = hydrateMonsterTraitFormRow(published)
    expect(hydrated).toEqual({
      ...published,
      details: '',
    })
  })
})
