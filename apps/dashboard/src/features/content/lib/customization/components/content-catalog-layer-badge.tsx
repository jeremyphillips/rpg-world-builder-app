import type { CatalogLayer } from '@rpg/contracts'
import { Badge, InlineMetadata, ModificationIndicator } from '@rpg/ui'

import { CATALOG_LAYER_BADGE } from '../../overview/catalog-layer-badge'

export type ContentCatalogLayerBadgeProps = {
  catalogLayer: CatalogLayer
  modified?: boolean
}

export function ContentCatalogLayerBadge({
  catalogLayer,
  modified = false,
}: ContentCatalogLayerBadgeProps) {
  const layer = CATALOG_LAYER_BADGE[catalogLayer]

  return (
    <Badge appearance={layer.appearance} tone={layer.tone}>
      <InlineMetadata role="supporting" density="compact" wrap={false}>
        <InlineMetadata.Item>{layer.label}</InlineMetadata.Item>
        {modified ? (
          <InlineMetadata.Item>
            <ModificationIndicator />
          </InlineMetadata.Item>
        ) : null}
      </InlineMetadata>
    </Badge>
  )
}
