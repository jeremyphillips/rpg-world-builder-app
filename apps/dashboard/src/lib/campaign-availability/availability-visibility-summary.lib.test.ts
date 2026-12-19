import { describe, expect, it } from 'vitest'

import { resolveAvailabilityVisibilitySummary } from './availability-visibility-summary.lib'

describe('resolveAvailabilityVisibilitySummary', () => {
  it('returns null when every scoped row is available', () => {
    expect(
      resolveAvailabilityVisibilitySummary({ mode: 'available', unavailableCount: 0 }),
    ).toBeNull()
  })

  it('shows Show with next mode all while unavailable rows are hidden', () => {
    expect(
      resolveAvailabilityVisibilitySummary({ mode: 'available', unavailableCount: 3 }),
    ).toEqual({
      countLabel: '3 unavailable',
      actionLabel: 'Show',
      nextMode: 'all',
      accessibleActionName: 'Show all campaign availability states',
    })
  })

  it('shows Hide with next mode available while unavailable rows are visible', () => {
    expect(resolveAvailabilityVisibilitySummary({ mode: 'all', unavailableCount: 1 })).toEqual({
      countLabel: '1 unavailable',
      actionLabel: 'Hide',
      nextMode: 'available',
      accessibleActionName: 'Hide unavailable items',
    })
  })

  it('returns null for unavailable-only overview mode', () => {
    expect(
      resolveAvailabilityVisibilitySummary({ mode: 'unavailable', unavailableCount: 4 }),
    ).toBeNull()
  })
})
