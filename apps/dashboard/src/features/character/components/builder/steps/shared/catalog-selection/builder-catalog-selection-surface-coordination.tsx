import { useCallback, useMemo, useRef } from 'react'

import type { BuilderCatalogSelectionSurfaceCoordination } from './builder-catalog-selection-surface-coordination.context'
import { BuilderCatalogSelectionSurfaceCoordinationContext } from './builder-catalog-selection-surface-coordination.context'

type ProviderProps = Pick<
  BuilderCatalogSelectionSurfaceCoordination,
  'sheetsEnabled' | 'surfaceClearNonce'
> & { children: React.ReactNode }

export function BuilderCatalogSelectionSurfaceCoordinationProvider({
  sheetsEnabled,
  surfaceClearNonce,
  children,
}: ProviderProps) {
  const returnFocusRef = useRef<HTMLElement | null>(null)
  const exploreReturnFocusRef = useRef<HTMLElement | null>(null)
  const explorePaneReturnFocusRef = useRef<HTMLElement | null>(null)

  const captureDetailsReturnFocus = useCallback(() => {
    const active = document.activeElement
    returnFocusRef.current = active instanceof HTMLElement ? active : null
  }, [])

  const restoreDetailsReturnFocus = useCallback((event: Event) => {
    const target = returnFocusRef.current
    if (target instanceof HTMLElement && target.isConnected) {
      event.preventDefault()
      target.focus()
    }
  }, [])

  const captureExploreReturnFocus = useCallback(() => {
    const active = document.activeElement
    exploreReturnFocusRef.current = active instanceof HTMLElement ? active : null
  }, [])

  const captureExplorePaneReturnFocus = useCallback(() => {
    const active = document.activeElement
    explorePaneReturnFocusRef.current = active instanceof HTMLElement ? active : null
  }, [])

  const restoreExploreReturnFocus = useCallback((event: Event) => {
    const target = exploreReturnFocusRef.current
    if (target instanceof HTMLElement && target.isConnected) {
      event.preventDefault()
      target.focus()
    }
  }, [])

  const restoreExplorePaneReturnFocus = useCallback(() => {
    const target = explorePaneReturnFocusRef.current
    if (target instanceof HTMLElement && target.isConnected) {
      target.focus()
    }
  }, [])

  const value = useMemo(
    () => ({
      sheetsEnabled,
      surfaceClearNonce,
      captureDetailsReturnFocus,
      restoreDetailsReturnFocus,
      captureExploreReturnFocus,
      captureExplorePaneReturnFocus,
      restoreExploreReturnFocus,
      restoreExplorePaneReturnFocus,
    }),
    [
      captureDetailsReturnFocus,
      captureExplorePaneReturnFocus,
      captureExploreReturnFocus,
      restoreDetailsReturnFocus,
      restoreExplorePaneReturnFocus,
      restoreExploreReturnFocus,
      sheetsEnabled,
      surfaceClearNonce,
    ],
  )

  return (
    <BuilderCatalogSelectionSurfaceCoordinationContext.Provider value={value}>
      {children}
    </BuilderCatalogSelectionSurfaceCoordinationContext.Provider>
  )
}
