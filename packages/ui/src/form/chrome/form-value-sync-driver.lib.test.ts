import { describe, expect, it } from 'vitest'

import { mergeDefaultsIntoCurrentValues } from './form-value-sync-driver.lib'

describe('mergeDefaultsIntoCurrentValues', () => {
  it('restores absent unregistered branches but preserves an explicit clear', () => {
    const defaults = { media: { revision: 0, images: [] } }
    const flags = { media: { revision: true } }
    expect(mergeDefaultsIntoCurrentValues({}, defaults, flags)).toEqual(defaults)
    expect(mergeDefaultsIntoCurrentValues({ media: undefined }, defaults, flags)).toEqual({
      media: undefined,
    })
  })

  it('preserves cleared optional values inside dirty subtrees', () => {
    const merged = mergeDefaultsIntoCurrentValues(
      { communication: {} },
      { communication: { telepathy: 60 } },
      { communication: { telepathy: true } },
    )

    expect(merged).toEqual({ communication: { telepathy: undefined } })
  })
})
