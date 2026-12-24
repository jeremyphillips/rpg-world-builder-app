import { describe, expect, it } from 'vitest'

import { findPatternADuplicates } from './pattern-a-duplicates'

describe('Pattern A duplicate tuple report', () => {
  it('returns an advisory list without throwing', () => {
    expect(Array.isArray(findPatternADuplicates())).toBe(true)
  })
})
