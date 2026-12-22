import { createContext, useContext } from 'react'

export type BuilderCatalogSelectionSurfaceCoordination = {
  sheetsEnabled: boolean
  surfaceClearNonce: number
}

const BuilderCatalogSelectionSurfaceCoordinationContext =
  createContext<BuilderCatalogSelectionSurfaceCoordination | null>(null)

export function useBuilderCatalogSelectionSurfaceCoordination(): BuilderCatalogSelectionSurfaceCoordination {
  const value = useContext(BuilderCatalogSelectionSurfaceCoordinationContext)
  if (!value) {
    return { sheetsEnabled: true, surfaceClearNonce: 0 }
  }
  return value
}

export { BuilderCatalogSelectionSurfaceCoordinationContext }
