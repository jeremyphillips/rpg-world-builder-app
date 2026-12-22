import type { MasterDetailCampaignAvailabilityFilter } from '@rpg/contracts'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react'

import type { MasterDetailAvailabilityVisibilitySupplementInput } from '@/lib/campaign-availability/master-detail-availability-visibility-supplement'

import { isMasterDetailRowVisible } from './master-detail-availability-state.lib'
import type { MasterDetailAvailabilityPresentation } from './master-detail-availability.types'
import { reconcileMasterDetailCollectionSelection } from './master-detail-collection-selection.lib'
import type { MasterDetailPanelVisibilitySession } from './master-detail-panel-visibility-session.lib'
import { useMasterDetailAvailabilityFilter } from './use-master-detail-availability-filter'

/**
 * Availability filter, combined-row counts, Show/Hide for any master-detail
 * collection. Input is the neutral presentation row — no form binding.
 */
export function useMasterDetailCollectionAvailability<
  T extends MasterDetailAvailabilityPresentation,
>({
  items,
  selectedId,
  onSelectedIdChange,
  panelVisibilitySession,
}: {
  items: readonly T[]
  selectedId: string | null
  onSelectedIdChange?: (id: string | null) => void
  panelVisibilitySession?: MasterDetailPanelVisibilitySession
}) {
  const filter = useMasterDetailAvailabilityFilter({
    items,
    selectedRowId: selectedId,
    onSelectedRowIdChange: onSelectedIdChange,
    panelVisibilitySession,
  })

  const isSelectedVisible = isMasterDetailRowVisible(items, selectedId, filter.showUnavailable)

  const {
    showUnavailable,
    scope,
    showUnavailableItems,
    hideUnavailableItems,
    revealAllUnavailable,
    resetVisibilityToAvailableOnly,
    ...filterRest
  } = filter

  const revealAllUnavailableRef = useRef(revealAllUnavailable)
  const onSelectedIdChangeRef = useRef(onSelectedIdChange)

  useLayoutEffect(() => {
    revealAllUnavailableRef.current = revealAllUnavailable
    onSelectedIdChangeRef.current = onSelectedIdChange
  }, [onSelectedIdChange, revealAllUnavailable])

  useLayoutEffect(() => {
    const change = onSelectedIdChangeRef.current
    if (!change) return
    const next = reconcileMasterDetailCollectionSelection(items, selectedId, showUnavailable)
    if (next !== selectedId) change(next)
  }, [items, selectedId, showUnavailable])

  const availabilityByIdRef = useRef<Map<string, boolean>>(new Map())

  useEffect(() => {
    if (showUnavailable) {
      availabilityByIdRef.current = new Map(items.map((item) => [item.rowId, item.isAvailable]))
      return
    }

    const previous = availabilityByIdRef.current
    if (selectedId) {
      const wasAvailable = previous.get(selectedId)
      const nowAvailable = items.find((item) => item.rowId === selectedId)?.isAvailable
      if (wasAvailable === true && nowAvailable === false) {
        revealAllUnavailableRef.current()
      }
    }

    availabilityByIdRef.current = new Map(items.map((item) => [item.rowId, item.isAvailable]))
  }, [items, selectedId, showUnavailable])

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

  const countSupplement = useMemo((): MasterDetailAvailabilityVisibilitySupplementInput => {
    const mode: MasterDetailCampaignAvailabilityFilter = showUnavailable ? 'all' : 'available'
    return { scope, mode, onModeChange }
  }, [scope, showUnavailable, onModeChange])

  const ensureRowVisibleForSelection = useCallback(
    (rowId: string) => {
      if (!isMasterDetailRowVisible(items, rowId, showUnavailable)) {
        revealAllUnavailable()
      }
    },
    [items, revealAllUnavailable, showUnavailable],
  )

  return {
    ...filterRest,
    showUnavailable,
    scope,
    showUnavailableItems,
    hideUnavailableItems,
    revealAllUnavailable,
    resetVisibilityToAvailableOnly,
    isSelectedVisible,
    countSupplement,
    ensureRowVisibleForSelection,
  }
}
