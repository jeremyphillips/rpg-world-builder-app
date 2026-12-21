import { describe, expect, it } from 'vitest'

import { buildMasterDetailAvailabilityPresentation } from '../master-detail-availability.types'
import {
  deriveMasterDetailAvailabilityScope,
  filterMasterDetailItems,
} from '../master-detail-availability-filter.lib'

const items = [
  buildMasterDetailAvailabilityPresentation('a', true),
  buildMasterDetailAvailabilityPresentation('b', true),
  buildMasterDetailAvailabilityPresentation('c', false),
]

describe('master-detail-availability-filter.lib', () => {
  it('filters to available rows only when Show is inactive', () => {
    expect(filterMasterDetailItems(items, { showUnavailable: false })).toEqual([items[0], items[1]])
  })

  it('includes unavailable rows when Show is active', () => {
    expect(filterMasterDetailItems(items, { showUnavailable: true })).toEqual(items)
  })

  it('derives campaign scope for master-detail modes', () => {
    const availableScope = deriveMasterDetailAvailabilityScope(items, false)
    const allScope = deriveMasterDetailAvailabilityScope(items, true)

    expect(availableScope.unavailableCount).toBe(1)
    expect(allScope.unavailableCount).toBe(1)
    expect(allScope.visibleCount).toBe(3)
  })
})
