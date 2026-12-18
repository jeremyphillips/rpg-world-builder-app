import type { CatalogLayer } from '@rpg/contracts'
import { Badge, InlineMetadata, ModificationIndicator, type BadgeSize } from '@rpg/ui'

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
      <InlineMetadata role="supporting" density="compact" wrap={false} align="center">
        <InlineMetadata.Item>{layer.label}</InlineMetadata.Item>
        {modified ? (
          <InlineMetadata.Item>
            {/* Always micro (10px) inside the badge so icon + label fit the pill. */}
            <ModificationIndicator size="sm" />
          </InlineMetadata.Item>
        ) : null}
      </InlineMetadata>
    </Badge>
  )
}
