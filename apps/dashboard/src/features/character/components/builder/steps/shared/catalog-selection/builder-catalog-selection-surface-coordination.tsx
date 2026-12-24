import { useCallback, useMemo, useRef } from 'react'

import type { BuilderCatalogSelectionSurfaceCoordination } from './builder-catalog-selection-surface-coordination.context'
import { BuilderCatalogSelectionSurfaceCoordinationContext } from './builder-catalog-selection-surface-coordination.context'

function findDialogButtonByAriaLabel(label: string): HTMLElement | null {
  const dialog = document.querySelector('[role="dialog"]')
  if (!dialog) return null
  for (const node of dialog.querySelectorAll('button[aria-label]')) {
    if (node instanceof HTMLElement && node.getAttribute('aria-label') === label) {
      return node
    }
  }
  return null
}

function resolveExploreSheetScrollport(anchor: HTMLElement | null): HTMLElement | null {
  const dialog =
    anchor?.closest('[role="dialog"]') ?? document.querySelector<HTMLElement>('[role="dialog"]')
  if (!dialog) return null
  const viewport = dialog.querySelector('.overflow-y-auto')
  return viewport instanceof HTMLElement ? viewport : null
}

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
  const explorePaneReturnFocusLabelRef = useRef<string | null>(null)
  const explorePaneScrollTopRef = useRef(0)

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

  const captureExplorePaneReturnFocus = useCallback((trigger?: HTMLElement | null) => {
    const active = trigger ?? document.activeElement
    explorePaneReturnFocusRef.current = active instanceof HTMLElement ? active : null
    explorePaneReturnFocusLabelRef.current =
      active instanceof HTMLElement ? active.getAttribute('aria-label') : null
    const scrollport = active instanceof HTMLElement ? resolveExploreSheetScrollport(active) : null
    explorePaneScrollTopRef.current = scrollport?.scrollTop ?? 0
  }, [])

  const restoreExploreReturnFocus = useCallback((event: Event) => {
    const target = exploreReturnFocusRef.current
    if (target instanceof HTMLElement && target.isConnected) {
      event.preventDefault()
      target.focus()
    }
  }, [])

  const restoreExplorePaneReturnFocus = useCallback(() => {
    let target = explorePaneReturnFocusRef.current
    if (!(target instanceof HTMLElement && target.isConnected)) {
      const label = explorePaneReturnFocusLabelRef.current
      target = label ? findDialogButtonByAriaLabel(label) : null
    }
    const scrollport = resolveExploreSheetScrollport(
      target instanceof HTMLElement && target.isConnected ? target : null,
    )
    if (scrollport) {
      scrollport.scrollTop = explorePaneScrollTopRef.current
    }
    if (target instanceof HTMLElement && target.isConnected) {
      target.focus({ preventScroll: true })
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
