import { describe, expect, it } from 'vitest'

import {
  fieldRowDividerVariants,
  interleaveFieldRowDividerTracks,
} from '../field-row-divider.variants'

describe('fieldRowDividerVariants', () => {
  it('maps comfortable rhythm to semantic divider geometry and tone', () => {
    expect(fieldRowDividerVariants({ rhythm: 'comfortable' })).toContain('ui-field-row-divider')
    expect(fieldRowDividerVariants({ rhythm: 'comfortable' })).toContain(
      'ui-field-row-divider--comfortable',
    )
    expect(fieldRowDividerVariants({ rhythm: 'comfortable' })).not.toContain('mx-8')
    expect(fieldRowDividerVariants({ rhythm: 'comfortable' })).not.toContain('border-l')
    expect(fieldRowDividerVariants({ rhythm: 'comfortable' })).toContain(
      'ui-field-row-divider--tone-subtle',
    )
  })

  it('maps compact rhythm to compact inline margin modifier', () => {
    expect(fieldRowDividerVariants({ rhythm: 'compact' })).toContain(
      'ui-field-row-divider--compact',
    )
    expect(fieldRowDividerVariants({ rhythm: 'compact' })).not.toContain('mx-6')
  })
})

describe('interleaveFieldRowDividerTracks', () => {
  it('inserts auto divider tracks between field tracks', () => {
    expect(interleaveFieldRowDividerTracks(['minmax(0, 6fr)', 'minmax(0, 6fr)'])).toEqual([
      'minmax(0, 6fr)',
      'auto',
      'minmax(0, 6fr)',
    ])
  })

  it('returns a single field track unchanged', () => {
    expect(interleaveFieldRowDividerTracks(['minmax(0, 1fr)'])).toEqual(['minmax(0, 1fr)'])
  })
})
