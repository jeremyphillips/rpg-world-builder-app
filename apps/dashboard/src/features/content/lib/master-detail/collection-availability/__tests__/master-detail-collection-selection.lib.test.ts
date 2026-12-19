import { describe, expect, it } from 'vitest'

import { buildMasterDetailAvailabilityPresentation } from '../master-detail-availability.types'
import {
  isMasterDetailRowInVisibleProjection,
  reconcileMasterDetailCollectionSelection,
  resolveFirstAvailableMasterDetailRowId,
} from '../master-detail-collection-selection.lib'

const items = [
  buildMasterDetailAvailabilityPresentation('a', false),
  buildMasterDetailAvailabilityPresentation('b', true),
  buildMasterDetailAvailabilityPresentation('c', false),
]

describe('master-detail-collection-selection.lib', () => {
  it('selects the first available row on initial visit', () => {
    expect(resolveFirstAvailableMasterDetailRowId(items)).toBe('b')
    expect(reconcileMasterDetailCollectionSelection(items, null, false)).toBe('b')
  })

  it('returns null when every row is unavailable in available-only mode', () => {
    const onlyUnavailable = [
      buildMasterDetailAvailabilityPresentation('a', false),
      buildMasterDetailAvailabilityPresentation('b', false),
    ]

    expect(reconcileMasterDetailCollectionSelection(onlyUnavailable, null, false)).toBeNull()
  })

  it('keeps a visible selection in place', () => {
    expect(reconcileMasterDetailCollectionSelection(items, 'b', false)).toBe('b')
    expect(isMasterDetailRowInVisibleProjection(items, 'c', true)).toBe(true)
    expect(isMasterDetailRowInVisibleProjection(items, 'c', false)).toBe(false)
  })

  it('reconciles hidden unavailable selections to a neighbor or clear', () => {
    expect(reconcileMasterDetailCollectionSelection(items, 'c', false)).toBe('b')
    expect(reconcileMasterDetailCollectionSelection(items, 'a', false)).toBe('b')
  })
})
