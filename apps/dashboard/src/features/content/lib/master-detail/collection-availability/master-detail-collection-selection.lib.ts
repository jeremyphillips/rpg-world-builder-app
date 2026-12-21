import { resolveNextAvailableMasterDetailRowId } from './master-detail-availability-state.lib'
import { filterMasterDetailItems } from './master-detail-availability-filter.lib'
import type { MasterDetailAvailabilityPresentation } from './master-detail-availability.types'

/** First available row in display order, or null when none exist. */
export function resolveFirstAvailableMasterDetailRowId(
  items: readonly MasterDetailAvailabilityPresentation[],
): string | null {
  return items.find((item) => item.isAvailable)?.rowId ?? null
}

export function isMasterDetailRowInVisibleProjection(
  items: readonly MasterDetailAvailabilityPresentation[],
  rowId: string | null,
  showUnavailable: boolean,
): boolean {
  if (!rowId) return false
  return filterMasterDetailItems(items, { showUnavailable }).some((item) => item.rowId === rowId)
}

/**
 * Keeps selection aligned with the visible projection without implicit pinning.
 * Returns null when nothing is visible in available-only mode (no invisible selection).
 */
export function reconcileMasterDetailCollectionSelection(
  items: readonly MasterDetailAvailabilityPresentation[],
  selectedRowId: string | null,
  showUnavailable: boolean,
): string | null {
  if (items.length === 0) return null

  if (
    selectedRowId &&
    isMasterDetailRowInVisibleProjection(items, selectedRowId, showUnavailable)
  ) {
    return selectedRowId
  }

  if (selectedRowId) {
    const neighbor = resolveNextAvailableMasterDetailRowId(items, selectedRowId)
    return neighbor ?? null
  }

  return resolveFirstAvailableMasterDetailRowId(items)
}
