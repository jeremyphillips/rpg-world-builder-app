import type { CampaignAvailabilityScope } from '@/lib/overview/campaign-availability-scope.lib'

import {
  deriveMasterDetailAvailabilityScope,
  filterMasterDetailItems,
} from './master-detail-availability-filter.lib'
import { resolveAdjacentIndex } from '../master-detail-selection'
import type { MasterDetailAvailabilityPresentation } from './master-detail-availability.types'

export type MasterDetailAvailabilityDerivedState<T extends MasterDetailAvailabilityPresentation> = {
  selectedUnavailable: boolean
  hiddenUnavailableCount: number
  visibleItems: T[]
  scope: CampaignAvailabilityScope
  canShowHiddenUnavailable: boolean
  canHideUnavailable: boolean
}

export function deriveHiddenUnavailableCount(
  items: readonly MasterDetailAvailabilityPresentation[],
  showUnavailable: boolean,
): number {
  if (showUnavailable) return 0
  return items.filter((item) => !item.isAvailable).length
}

export function isMasterDetailRowVisible(
  items: readonly MasterDetailAvailabilityPresentation[],
  rowId: string | null,
  showUnavailable: boolean,
): boolean {
  if (!rowId) return false
  return filterMasterDetailItems(items, { showUnavailable }).some((item) => item.rowId === rowId)
}

export function resolveNextAvailableMasterDetailRowId(
  items: readonly MasterDetailAvailabilityPresentation[],
  selectedRowId: string,
): string | null {
  const selectedIndex = items.findIndex((item) => item.rowId === selectedRowId)
  if (selectedIndex === -1) return null

  const nextIndex = resolveAdjacentIndex(
    items.length,
    selectedIndex,
    (index) => items[index]?.isAvailable === true,
  )
  return nextIndex === null ? null : (items[nextIndex]?.rowId ?? null)
}

/**
 * Resolves the next selected row after an explicit Hide action.
 * Returns a row id when the selected unavailable row must move; otherwise `undefined`
 * to keep the current selection (available rows, or hidden unavailable with no fallback).
 */
export function resolveMasterDetailSelectionAfterHide(
  items: readonly MasterDetailAvailabilityPresentation[],
  selectedRowId: string | null,
): string | undefined {
  if (!selectedRowId) return undefined

  const selected = items.find((item) => item.rowId === selectedRowId)
  if (!selected || selected.isAvailable) return undefined

  return resolveNextAvailableMasterDetailRowId(items, selectedRowId) ?? undefined
}

export function deriveMasterDetailAvailabilityState<T extends MasterDetailAvailabilityPresentation>(
  items: readonly T[],
  selectedRowId: string | null,
  showUnavailable: boolean,
): MasterDetailAvailabilityDerivedState<T> {
  const visibleItems = filterMasterDetailItems(items, { showUnavailable })
  const scope = deriveMasterDetailAvailabilityScope(items, showUnavailable)
  const hiddenUnavailableCount = deriveHiddenUnavailableCount(items, showUnavailable)

  const selected = selectedRowId ? items.find((item) => item.rowId === selectedRowId) : undefined
  const selectedUnavailable = Boolean(selected && !selected.isAvailable)

  return {
    selectedUnavailable,
    hiddenUnavailableCount,
    visibleItems,
    scope,
    canShowHiddenUnavailable: !showUnavailable && hiddenUnavailableCount > 0,
    canHideUnavailable: showUnavailable && scope.unavailableCount > 0,
  }
}
