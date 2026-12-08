import { describe, expect, it } from 'vitest'

import { SpellEntryMetadataLines } from '../spell-frequency-field'

describe('SpellEntryMetadataLines', () => {
  it('returns null when both lists are empty', () => {
    expect(SpellEntryMetadataLines({ catalog: [], frequency: [] })).toBeNull()
  })
})
