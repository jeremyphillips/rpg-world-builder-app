import { describe, expect, it } from 'vitest'

import { buildMasterDetailAvailabilityPresentation } from '../master-detail-availability.types'
import {
  deriveHiddenUnavailableCount,
  deriveMasterDetailAvailabilityState,
  isMasterDetailRowVisible,
  resolveMasterDetailSelectionAfterHide,
  resolveNextAvailableMasterDetailRowId,
} from '../master-detail-availability-state.lib'

const items = [
  buildMasterDetailAvailabilityPresentation('a', true),
  buildMasterDetailAvailabilityPresentation('b', true),
  buildMasterDetailAvailabilityPresentation('c', false),
  buildMasterDetailAvailabilityPresentation('d', false),
]

describe('master-detail-availability-state.lib', () => {
  it('does not pin unavailable selections into the visible list', () => {
    const state = deriveMasterDetailAvailabilityState(items, 'c', false)

    expect(state.selectedUnavailable).toBe(true)
    expect(state.visibleItems.map((item) => item.rowId)).toEqual(['a', 'b'])
    expect(state.hiddenUnavailableCount).toBe(2)
    expect(state.canShowHiddenUnavailable).toBe(true)
    expect(isMasterDetailRowVisible(items, 'c', false)).toBe(false)
  })

  it('counts all hidden unavailable rows without subtracting the selected row', () => {
    const state = deriveMasterDetailAvailabilityState(items, 'a', false)

    expect(state.visibleItems.map((item) => item.rowId)).toEqual(['a', 'b'])
    expect(state.hiddenUnavailableCount).toBe(2)
    expect(state.canShowHiddenUnavailable).toBe(true)
  })

  it('omits Show when every row is available', () => {
    const onlyAvailable = [
      buildMasterDetailAvailabilityPresentation('a', true),
      buildMasterDetailAvailabilityPresentation('b', true),
    ]
    const state = deriveMasterDetailAvailabilityState(onlyAvailable, 'a', false)

    expect(state.hiddenUnavailableCount).toBe(0)
    expect(state.canShowHiddenUnavailable).toBe(false)
  })

  it('reveals unavailable rows when Show is active', () => {
    const state = deriveMasterDetailAvailabilityState(items, 'c', true)

    expect(state.visibleItems.map((item) => item.rowId)).toEqual(['a', 'b', 'c', 'd'])
    expect(state.hiddenUnavailableCount).toBe(0)
    expect(state.canShowHiddenUnavailable).toBe(false)
    expect(state.canHideUnavailable).toBe(true)
  })

  it('moves selection to the next available row when Hide is explicit on an unavailable selection', () => {
    expect(resolveMasterDetailSelectionAfterHide(items, 'c')).toBe('b')
    expect(resolveMasterDetailSelectionAfterHide(items, 'd')).toBe('b')
  })

  it('falls back to the previous available row when no next row exists', () => {
    const onlyTrailingUnavailable = [
      buildMasterDetailAvailabilityPresentation('a', true),
      buildMasterDetailAvailabilityPresentation('b', false),
    ]

    expect(resolveMasterDetailSelectionAfterHide(onlyTrailingUnavailable, 'b')).toBe('a')
    expect(resolveNextAvailableMasterDetailRowId(onlyTrailingUnavailable, 'b')).toBe('a')
  })

  it('keeps the current selection when Hide has no available fallback', () => {
    const onlyUnavailable = [
      buildMasterDetailAvailabilityPresentation('a', false),
      buildMasterDetailAvailabilityPresentation('b', false),
    ]

    expect(resolveMasterDetailSelectionAfterHide(onlyUnavailable, 'a')).toBeUndefined()
    expect(isMasterDetailRowVisible(onlyUnavailable, 'a', false)).toBe(false)
  })

  it('derives hidden unavailable counts from the full unavailable set', () => {
    expect(deriveHiddenUnavailableCount(items, false)).toBe(2)
    expect(deriveHiddenUnavailableCount(items, true)).toBe(0)
  })

  it('leaves available selections unchanged when Hide is explicit', () => {
    expect(resolveMasterDetailSelectionAfterHide(items, 'a')).toBeUndefined()
    expect(resolveMasterDetailSelectionAfterHide(items, 'b')).toBeUndefined()
  })
})
