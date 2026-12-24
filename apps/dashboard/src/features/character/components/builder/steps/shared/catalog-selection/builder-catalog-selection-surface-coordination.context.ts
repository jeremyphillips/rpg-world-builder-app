import { createContext, useContext } from 'react'

export type BuilderCatalogSelectionSurfaceCoordination = {
  sheetsEnabled: boolean
  surfaceClearNonce: number
  captureDetailsReturnFocus: () => void
  restoreDetailsReturnFocus: (event: Event) => void
  captureExploreReturnFocus: () => void
  captureExplorePaneReturnFocus: (trigger?: HTMLElement | null) => void
  restoreExploreReturnFocus: (event: Event) => void
  restoreExplorePaneReturnFocus: () => void
}

const noopCapture = () => {}
const noopRestoreEvent = (_event: Event) => {}
const noopRestorePane = () => {}

const defaultCoordination: BuilderCatalogSelectionSurfaceCoordination = {
  sheetsEnabled: true,
  surfaceClearNonce: 0,
  captureDetailsReturnFocus: noopCapture,
  restoreDetailsReturnFocus: noopRestoreEvent,
  captureExploreReturnFocus: noopCapture,
  captureExplorePaneReturnFocus: noopCapture,
  restoreExploreReturnFocus: noopRestoreEvent,
  restoreExplorePaneReturnFocus: noopRestorePane,
}

const BuilderCatalogSelectionSurfaceCoordinationContext =
  createContext<BuilderCatalogSelectionSurfaceCoordination | null>(null)

export function useBuilderCatalogSelectionSurfaceCoordination(): BuilderCatalogSelectionSurfaceCoordination {
  const value = useContext(BuilderCatalogSelectionSurfaceCoordinationContext)
  if (!value) {
    return defaultCoordination
  }
  return value
}

export { BuilderCatalogSelectionSurfaceCoordinationContext }
