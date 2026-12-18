import { describe, expect, it } from 'vitest'

import { CONTENT_STATE_ICONS, contentStateIcon } from '../content-state-icons.map'

describe('contentStateIcon', () => {
  it('returns the canonical glyph for each content state', () => {
    expect(contentStateIcon('modified')).toBe('file-pen')
    expect(CONTENT_STATE_ICONS.modified).toBe('file-pen')
  })
})
