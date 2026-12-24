import { useCallback, useEffect, useRef, useState } from 'react'

import type { BuilderCatalogSelectionDetailsTarget } from './builder-catalog-selection.types'
import { useBuilderCatalogSelectionSurfaceCoordination } from './builder-catalog-selection-surface-coordination.context'

export function useBuilderCatalogSelectionSurfaces(graphChangeProposalOpen: boolean) {
  const { captureDetailsReturnFocus, restoreDetailsReturnFocus } =
    useBuilderCatalogSelectionSurfaceCoordination()
  const suspendedRef = useRef<BuilderCatalogSelectionDetailsTarget | null>(null)
  const [openDetails, setOpenDetailsState] = useState<BuilderCatalogSelectionDetailsTarget | null>(
    null,
  )

  const setOpenDetails = useCallback(
    (target: BuilderCatalogSelectionDetailsTarget | null) => {
      if (target) {
        captureDetailsReturnFocus()
      }
      setOpenDetailsState(target)
    },
    [captureDetailsReturnFocus],
  )

  const suspendOpenSurfaces = useCallback(() => {
    setOpenDetailsState((current) => {
      if (current) {
        suspendedRef.current = current
      }
      return null
    })
  }, [])

  const restoreSuspendedSurface = useCallback(() => {
    if (suspendedRef.current) {
      setOpenDetailsState(suspendedRef.current)
      suspendedRef.current = null
    }
  }, [])

  const clearSuspendedSurfaces = useCallback(() => {
    suspendedRef.current = null
    setOpenDetailsState(null)
  }, [])

  useEffect(() => {
    if (graphChangeProposalOpen) {
      suspendOpenSurfaces()
      return
    }
    restoreSuspendedSurface()
  }, [graphChangeProposalOpen, restoreSuspendedSurface, suspendOpenSurfaces])

  return {
    openDetails,
    setOpenDetails,
    clearSuspendedSurfaces,
    restoreDetailsReturnFocus,
  }
}
