import { describe, expect, it } from 'vitest'

import { builderFactSummaryRowDividerClasses } from './builder-fact-summary.variants'

describe('builderFactSummaryRowDividerClasses', () => {
  it('uses dash-builder-divider with vertical margin on the composed string', () => {
    const tokens = builderFactSummaryRowDividerClasses.split(/\s+/).filter(Boolean)
    expect(tokens).toContain('dash-builder-divider')
    expect(tokens).toContain('my-2')
  })
})
