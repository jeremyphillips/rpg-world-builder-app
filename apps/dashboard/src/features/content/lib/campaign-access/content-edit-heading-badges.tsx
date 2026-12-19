import type {
  CatalogLayer,
  ContentStatus,
  ContentTypeKey,
  ResolvedContentCampaignAccess,
} from '@rpg/contracts'
import { Badge } from '@rpg/ui'

import { ContentCatalogLayerBadge } from '../customization/components/content-catalog-layer-badge'
import { shouldPresentCatalogLayer } from '../content-type-presentation'

export interface ContentEditHeadingBadgesProps {
  contentType: ContentTypeKey
  catalogLayer: CatalogLayer
  status: ContentStatus
  campaignAccess: ResolvedContentCampaignAccess
  /** When true, the Draft badge is omitted (shown on the preview rail instead). */
  omitDraft?: boolean
  /** Persisted customization state from the list row (not dirty form state). */
  modified?: boolean
}

export function ContentEditHeadingBadges({
  contentType,
  catalogLayer,
  status,
  campaignAccess,
  omitDraft = false,
  modified = false,
}: ContentEditHeadingBadgesProps) {
  const isDraft = !omitDraft && catalogLayer === 'homebrew' && status === 'draft'
  const showCatalogLayer = shouldPresentCatalogLayer(contentType)

  return (
    <div className="flex flex-wrap items-center gap-2">
      {isDraft ? (
        <Badge appearance="outline" tone="warning">
          Draft
        </Badge>
      ) : campaignAccess.effectiveAudience === 'none' ? (
        <Badge appearance="outline" tone="warning">
          Inactive
        </Badge>
      ) : null}
      {showCatalogLayer ? (
        <ContentCatalogLayerBadge catalogLayer={catalogLayer} modified={modified} />
      ) : null}
    </div>
  )
}
