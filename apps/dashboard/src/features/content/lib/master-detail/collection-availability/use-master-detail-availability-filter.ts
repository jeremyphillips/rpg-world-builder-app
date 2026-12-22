import { useCallback, useMemo, useState } from 'react'

import {
  deriveMasterDetailAvailabilityState,
  resolveMasterDetailSelectionAfterHide,
} from './master-detail-availability-state.lib'
import type { MasterDetailAvailabilityPresentation } from './master-detail-availability.types'
import {
  readMasterDetailPanelShowUnavailable,
  writeMasterDetailPanelShowUnavailable,
  type MasterDetailPanelVisibilitySession,
} from './master-detail-panel-visibility-session.lib'

export function useMasterDetailAvailabilityFilter<T extends MasterDetailAvailabilityPresentation>({
  items,
  selectedRowId,
  onSelectedRowIdChange,
  panelVisibilitySession,
}: {
  items: readonly T[]
  selectedRowId: string | null
  /**
   * Called when Hide moves selection off an unavailable row, or when reconciliation clears
   * selection (`null`).
   */
  onSelectedRowIdChange?: (rowId: string | null) => void
  panelVisibilitySession?: MasterDetailPanelVisibilitySession
}) {
  const visibilityScopeKey = panelVisibilitySession?.scopeKey
  const visibilityResetEpoch = panelVisibilitySession?.resetEpoch ?? 0
  const persistedShowUnavailable = useMemo(
    () =>
      visibilityScopeKey
        ? readMasterDetailPanelShowUnavailable({
            scopeKey: visibilityScopeKey,
            resetEpoch: visibilityResetEpoch,
          })
        : false,
    [visibilityResetEpoch, visibilityScopeKey],
  )
  const panelVisibilitySessionIdentity =
    visibilityScopeKey === undefined ? null : `${visibilityScopeKey}:${visibilityResetEpoch}`
  const [overrideState, setOverrideState] = useState<{
    session: string | null
    value: boolean
  } | null>(null)
  const showUnavailable =
    overrideState?.session === panelVisibilitySessionIdentity
      ? overrideState.value
      : persistedShowUnavailable

  const persistShowUnavailable = useCallback(
    (next: boolean) => {
      setOverrideState({ session: panelVisibilitySessionIdentity, value: next })
      if (panelVisibilitySession) {
        writeMasterDetailPanelShowUnavailable(panelVisibilitySession, next)
      }
    },
    [panelVisibilitySession],
  )

  const state = useMemo(
    () => deriveMasterDetailAvailabilityState(items, selectedRowId, showUnavailable),
    [items, selectedRowId, showUnavailable],
  )

  const showUnavailableItems = useCallback(() => {
    persistShowUnavailable(true)
  }, [persistShowUnavailable])

  const hideUnavailableItems = useCallback(() => {
    const nextSelectedRowId = resolveMasterDetailSelectionAfterHide(items, selectedRowId)
    if (nextSelectedRowId !== undefined) {
      onSelectedRowIdChange?.(nextSelectedRowId)
    }
    persistShowUnavailable(false)
  }, [items, onSelectedRowIdChange, persistShowUnavailable, selectedRowId])

  const resetVisibilityToAvailableOnly = useCallback(() => {
    persistShowUnavailable(false)
  }, [persistShowUnavailable])

  return {
    showUnavailable,
    ...state,
    showUnavailableItems,
    hideUnavailableItems,
    revealAllUnavailable: showUnavailableItems,
    resetVisibilityToAvailableOnly,
  }
}
