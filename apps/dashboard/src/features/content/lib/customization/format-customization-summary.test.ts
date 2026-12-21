import { emptyOverlayChangeCounts } from '@rpg/contracts'
import { describe, expect, it } from 'vitest'

import { formatCustomizationSummary } from './format-customization-summary'

describe('formatCustomizationSummary', () => {
  it('omits zero categories and pluralizes in approved order', () => {
    expect(
      formatCustomizationSummary({
        ...emptyOverlayChangeCounts(),
        changedValueCount: 2,
        changedItemCount: 1,
        reorderedListCount: 1,
        addedItemCount: 1,
        removedItemCount: 1,
        totalCount: 6,
      }),
    ).toBe('2 changed values · 1 changed item · 1 reordered list · 1 added item · 1 removed item')
  })

  it('uses singular labels for a count of one', () => {
    expect(
      formatCustomizationSummary({
        ...emptyOverlayChangeCounts(),
        changedValueCount: 1,
        totalCount: 1,
      }),
    ).toBe('1 changed value')
  })

  it('returns an empty string when every count is zero', () => {
    expect(formatCustomizationSummary(emptyOverlayChangeCounts())).toBe('')
  })
})
