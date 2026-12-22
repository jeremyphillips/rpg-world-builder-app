import type { BuilderCatalogSelectionSurfaceCoordination } from './builder-catalog-selection-surface-coordination.context'
import { BuilderCatalogSelectionSurfaceCoordinationContext } from './builder-catalog-selection-surface-coordination.context'

export function BuilderCatalogSelectionSurfaceCoordinationProvider({
  sheetsEnabled,
  surfaceClearNonce,
  children,
}: BuilderCatalogSelectionSurfaceCoordination & { children: React.ReactNode }) {
  return (
    <BuilderCatalogSelectionSurfaceCoordinationContext.Provider
      value={{ sheetsEnabled, surfaceClearNonce }}
    >
      {children}
    </BuilderCatalogSelectionSurfaceCoordinationContext.Provider>
  )
}
