import type { CatalogLayer } from '@rpg/contracts'
import { INLINE_METADATA_SEPARATOR } from '@rpg/contracts/primitives'
import { Badge, ModificationIndicator, type BadgeSize } from '@rpg/ui'

import { CATALOG_LAYER_BADGE } from '../../overview/catalog-layer-badge'

export type ContentCatalogLayerBadgeProps = {
  catalogLayer: CatalogLayer
  modified?: boolean
  /** Badge chrome size. List tables use `sm`; edit headings use `md`. */
  size?: Extract<BadgeSize, 'sm' | 'md'>
}

/**
 * Catalog-layer badge with optional campaign modification indicator.
 * Owns System · [file-pen] Modified composition for list and edit surfaces.
 */
export function ContentCatalogLayerBadge({
  catalogLayer,
  modified = false,
  size = 'md',
}: ContentCatalogLayerBadgeProps) {
  const layer = CATALOG_LAYER_BADGE[catalogLayer]

  return (
    <Badge appearance={layer.appearance} tone={layer.tone} size={size}>
      <span>{layer.label}</span>
      {modified ? (
        <>
          <span aria-hidden>{INLINE_METADATA_SEPARATOR}</span>
          <ModificationIndicator size="sm" />
        </>
      ) : null}
    </Badge>
  )
}
