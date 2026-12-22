import { useCallback, useMemo, useRef } from 'react'

import type { ContentCustomizationSummary, ContentUsageBlocker } from '@rpg/contracts'
import { useState } from 'react'

import { useCanManageCampaign } from '@/features/campaign'

import type { AnyContentFormDef, ContentFormCtx } from '../forms/registry/content-form-registry'
import { resolveCustomizationSections } from './resolve-customization-sections'
import type { CustomizationSection } from './customization.types'
import {
  useContentCustomization,
  useContentResetAvailability,
  useResetContentCustomization,
} from './use-content-customization'

export type ContentCustomizationSurfaceInput = {
  def: Pick<
    AnyContentFormDef,
    | 'routeKey'
    | 'queryKey'
    | 'invalidateQueryKeys'
    | 'buildFields'
    | 'buildTabs'
    | 'nameField'
    | 'customization'
  >
  campaignId: string
  entity: { id: string; name: string }
  summary: ContentCustomizationSummary
  overlayVersion: string | null
  ctx: ContentFormCtx
  drawerOpen: boolean
  hasUnsavedEdits?: boolean
  onDrawerClose?: () => void
  onResetSuccess?: (entity: { id: string; name: string }) => void
}

export function useContentCustomizationSurface({
  def,
  campaignId,
  entity,
  summary,
  overlayVersion,
  ctx,
  drawerOpen,
  hasUnsavedEdits = false,
  onDrawerClose,
  onResetSuccess,
}: ContentCustomizationSurfaceInput) {
  const canManage = useCanManageCampaign(campaignId)
  const [resetDialogOpen, setResetDialogOpen] = useState(false)
  const [postResetBlockers, setPostResetBlockers] = useState<ContentUsageBlocker[] | undefined>()
  const postResetWarningActive = (postResetBlockers?.length ?? 0) > 0
  const showSurface =
    canManage && (summary.state === 'modified' || drawerOpen || postResetWarningActive)
  const [resetBlockers, setResetBlockers] = useState<ContentUsageBlocker[]>([])
  const [resetBlocked, setResetBlocked] = useState(false)
  const settleHandledRef = useRef<string | null>(null)

  const customizationQuery = useContentCustomization(def, campaignId, entity.id)
  const resetAvailability = useContentResetAvailability(def, campaignId, entity.id, {
    enabled: drawerOpen,
  })
  const resetMutation = useResetContentCustomization(def, campaignId, entity.id)

  const sections: CustomizationSection[] = useMemo(() => {
    if (customizationQuery.data?.status !== 'resolved') return []
    return resolveCustomizationSections(def, ctx, customizationQuery.data.changeSet)
  }, [ctx, customizationQuery.data, def])

  const prepareDrawerOpen = useCallback(() => {
    setPostResetBlockers(undefined)
    setResetBlocked(false)
    setResetBlockers([])
    setResetDialogOpen(false)
  }, [])

  const handleResetConfirm = useCallback(() => {
    settleHandledRef.current = null
    resetMutation.mutate(
      {
        entity: { id: entity.id, name: entity.name },
        overlayVersion,
      },
      {
        onSettled: (data, error) => {
          setResetDialogOpen(false)
          if (error || !data) return

          if (data.status === 'reset_blocked') {
            setResetBlocked(true)
            setResetBlockers(data.blockers)
            return
          }

          onResetSuccess?.(data.entity)

          if (data.postResetReferences.length > 0) {
            setPostResetBlockers(data.postResetReferences)
            return
          }

          onDrawerClose?.()
        },
      },
    )
  }, [entity.id, entity.name, onDrawerClose, onResetSuccess, overlayVersion, resetMutation])

  return {
    showSurface,
    prepareDrawerOpen,
    counts: summary.counts,
    sections,
    postResetBlockers,
    resetBlockers,
    resetBlocked:
      resetBlocked || (resetAvailability.data?.status === 'blocked' && !postResetBlockers?.length),
    effectiveResetBlockers:
      resetBlockers.length > 0
        ? resetBlockers
        : resetAvailability.data?.status === 'blocked'
          ? resetAvailability.data.blockers
          : [],
    hasUnsavedEdits,
    isChangeSetLoading: drawerOpen && customizationQuery.isPending,
    isChangeSetError: drawerOpen && customizationQuery.isError,
    isRetryingChangeSet:
      drawerOpen && customizationQuery.isFetching && !customizationQuery.isPending,
    onRetryChangeSet: () => void customizationQuery.refetch(),
    onResetConfirm: handleResetConfirm,
    resetConfirmPending: resetMutation.isPending,
    resetDialogOpen,
    onResetDialogOpenChange: setResetDialogOpen,
  }
}
