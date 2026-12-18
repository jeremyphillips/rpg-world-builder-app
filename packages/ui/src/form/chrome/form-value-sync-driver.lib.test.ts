import { describe, expect, it } from 'vitest'

import { mergeDefaultsIntoCurrentValues } from './form-value-sync-driver.lib'

describe('mergeDefaultsIntoCurrentValues', () => {
  it('preserves cleared optional values inside dirty subtrees', () => {
    const merged = mergeDefaultsIntoCurrentValues(
      { communication: {} },
      { communication: { telepathy: 60 } },
      { communication: { telepathy: true } },
    )

    expect(merged).toEqual({ communication: { telepathy: undefined } })
  })
})
