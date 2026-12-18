import { describe, expect, it } from 'vitest'

import { buildFormSaveLifecyclePathDivergenceReport } from '../form-save-lifecycle-divergence.lib'

describe('buildFormSaveLifecyclePathDivergenceReport', () => {
  it('returns empty when participating documents match', () => {
    expect(
      buildFormSaveLifecyclePathDivergenceReport({
        baseline: { name: 'A', sizes: ['medium'] },
        settledLive: { name: 'A', sizes: ['medium'] },
      }),
    ).toEqual([])
  })

  it('lists leaf paths that diverge after settle', () => {
    const report = buildFormSaveLifecyclePathDivergenceReport({
      baseline: { name: 'A', sizes: ['medium'] },
      settledLive: { name: 'A', sizes: ['small'] },
    })

    expect(report).toEqual([
      expect.objectContaining({
        path: 'sizes.0',
        equalityLayer: 'raw-form',
      }),
    ])
  })
})
