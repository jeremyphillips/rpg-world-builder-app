import type { ContentFormCtx } from '../forms/registry/content-form-registry'
import type { AvailabilityReason } from '@/lib/availability'
import type { MasterDetailListItem } from './master-detail-list-item.types'
import type { MasterDetailCaptionFacts } from './master-detail-caption-facts'
import type { ContentRowIdentityKey } from '../../facing/content-row-identity.types'
import { resolveMasterDetailRowKey } from './content-campaign-availability'
import { resolveEmbeddedRowMeta } from './resolve-embedded-row-meta'

export interface BuildEmbeddedMasterDetailListItemParams {
  field: { id: string }
  index: number
  row: { id?: string } | undefined
  entityCatalogLayer: ContentFormCtx['entityCatalogLayer']
  persistedRowIds?: ReadonlySet<string>
  systemOriginRowIds?: ReadonlySet<string>
  getRowIssueCount: (index: number) => number
  title: string
  captionContentKey?: ContentRowIdentityKey
  captionFacts?: MasterDetailCaptionFacts
  sectionLabel?: string
  showDelete?: boolean
  extraReasons?: readonly AvailabilityReason[]
}

/** Builds a list row. Callers supply classification. They cannot replace provenance or persistence. */
export function buildEmbeddedMasterDetailListItem({
  field,
  index,
  row,
  entityCatalogLayer,
  persistedRowIds,
  systemOriginRowIds,
  getRowIssueCount,
  title,
  captionContentKey,
  captionFacts,
  sectionLabel,
  showDelete = true,
  extraReasons = [],
}: BuildEmbeddedMasterDetailListItemParams): MasterDetailListItem {
  const rowMeta = resolveEmbeddedRowMeta({
    row,
    entityCatalogLayer,
    persistedRowIds,
    systemOriginRowIds,
    extraReasons,
  })
  const issueCount = getRowIssueCount(index)

  return {
    id: resolveMasterDetailRowKey(field.id, row),
    title,
    meta: {
      provenance: rowMeta.provenance,
      persistence: rowMeta.persistence,
      ...(captionContentKey && captionFacts ? { captionContentKey, captionFacts } : {}),
      ...(sectionLabel ? { sectionLabel } : {}),
    },
    deletable: showDelete && rowMeta.deletable,
    issueCount,
    hasError: issueCount > 0,
  }
}
