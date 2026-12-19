import { describe, expect, it } from 'vitest'

import {
  availableBodyRows,
  effectiveBodyRowAvailable,
  isBodyRowAvailable,
  overlayBodyRowAvailabilityValuesDiffer,
} from '../body-row-availability'

describe('isBodyRowAvailable', () => {
  it('treats omitted and true as available', () => {
    expect(isBodyRowAvailable({})).toBe(true)
    expect(isBodyRowAvailable({ available: true })).toBe(true)
  })

  it('treats false as unavailable', () => {
    expect(isBodyRowAvailable({ available: false })).toBe(false)
  })
})

describe('overlay body row availability comparison', () => {
  it('treats omitted and true as equivalent for overlay changes', () => {
    expect(overlayBodyRowAvailabilityValuesDiffer(undefined, true)).toBe(false)
    expect(overlayBodyRowAvailabilityValuesDiffer(true, undefined)).toBe(false)
    expect(effectiveBodyRowAvailable(undefined)).toBe(true)
    expect(effectiveBodyRowAvailable(true)).toBe(true)
  })

  it('detects unavailable campaign overrides', () => {
    expect(overlayBodyRowAvailabilityValuesDiffer(undefined, false)).toBe(true)
    expect(overlayBodyRowAvailabilityValuesDiffer(false, true)).toBe(true)
  })
})

describe('availableBodyRows', () => {
  it('filters unavailable rows', () => {
    const rows = [{ id: 'a', available: true }, { id: 'b', available: false }, { id: 'c' }]
    expect(availableBodyRows(rows).map((row) => row.id)).toEqual(['a', 'c'])
  })
})
