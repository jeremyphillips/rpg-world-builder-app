import { describe, expect, it } from 'vitest'

import { shouldRenderValuesTierSeparator } from './table-builder-tier-separator.lib'

describe('table-builder values tier separator', () => {
  it('detects when the values grid should render a tier band', () => {
    expect(shouldRenderValuesTierSeparator(20, 20, 'Epic Destiny', 21)).toBe(true)
    expect(shouldRenderValuesTierSeparator(20, 20, 'Epic Destiny', 20)).toBe(false)
    expect(shouldRenderValuesTierSeparator(19, 20, 'Epic Destiny', 21)).toBe(false)
  })
})
