import { describe, expect, it } from 'vitest'

import {
  resolveOverlayBaselineDrift,
  systemOverlayIntentHasSignal,
} from '../form-save-lifecycle-overlay-drift.lib'

describe('form-save-lifecycle-overlay-drift', () => {
  it('detects signal in overlay intent deltas', () => {
    expect(systemOverlayIntentHasSignal({})).toBe(false)
    expect(systemOverlayIntentHasSignal({ set: { name: 'x' } })).toBe(true)
  })

  it('returns false when overlay baseline or system wiring is missing', () => {
    expect(
      resolveOverlayBaselineDrift({
        def: { routeKey: 'monsters' } as never,
        catalogLayer: 'homebrew',
        layoutCtx: {} as never,
        validationIntent: 'publish',
        overlayBaseline: { name: 'Seed' },
        catalogSeed: { name: 'Seed' },
        formValues: { name: 'Edited' },
      }),
    ).toBe(false)
  })
})
