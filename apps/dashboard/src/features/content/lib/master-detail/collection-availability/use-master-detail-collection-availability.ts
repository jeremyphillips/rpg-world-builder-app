import type { MasterDetailCampaignAvailabilityFilter } from '@rpg/contracts'
import { useCallback, useMemo } from 'react'

import { isMasterDetailRowVisible } from './master-detail-availability-state.lib'
import type { MasterDetailAvailabilityPresentation } from './master-detail-availability.types'
import { useMasterDetailAvailabilityFilter } from './use-master-detail-availability-filter'

/**
 * Availability filter, combined-row counts, and Show/Hide for any master-detail
 * collection. Input is the neutral presentation row — no form binding.
 */
export function useMasterDetailCollectionAvailability<
  T extends MasterDetailAvailabilityPresentation,
>({
  items,
  selectedId,
  onSelectedIdChange,
}: {
  items: readonly T[]
  selectedId: string | null
  onSelectedIdChange?: (id: string) => void
}) {
  const filter = useMasterDetailAvailabilityFilter({
    items,
    selectedRowId: selectedId,
    onSelectedRowIdChange: onSelectedIdChange,
  })

  const isSelectedVisible = isMasterDetailRowVisible(
    items,
    selectedId,
    filter.showUnavailable,
    filter.pinnedRowId,
  )

  const { showUnavailable, scope, showUnavailableItems, hideUnavailableItems, ...filterRest } =
    filter

  const onModeChange = useCallback(
    (next: MasterDetailCampaignAvailabilityFilter) => {
      if (next === 'all') {
        showUnavailableItems()
        return
      }
      hideUnavailableItems()
    },
    [hideUnavailableItems, showUnavailableItems],
  )

  const countSupplement = useMemo(
    () => ({
      scope,
      mode: (showUnavailable
        ? 'all'
        : 'available') satisfies MasterDetailCampaignAvailabilityFilter,
      onModeChange,
    }),
    [scope, showUnavailable, onModeChange],
  )

  return {
    ...filterRest,
    showUnavailable,
    scope,
    showUnavailableItems,
    hideUnavailableItems,
    isSelectedVisible,
    countSupplement,
  }
}
