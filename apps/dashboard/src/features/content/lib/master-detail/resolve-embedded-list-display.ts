import type { MasterDetailListItem } from './master-detail-list-item.types'
import type { MasterDetailItemNounTerm } from './master-detail-item-noun'
import type { MasterDetailListMetaInput } from './master-detail-row-title'
import {
  resolveMasterDetailRowTitle,
  type MasterDetailRowTitleConfig,
  type MasterDetailTitleResolution,
} from './master-detail-row-title'
import type { FormEmbeddedMasterDetailMapListItemContext } from './use-embedded-master-detail-rows'
import { isEmbeddedFieldArrayRowReady } from './resolve-embedded-field-array-row'

export type EmbeddedListDisplay = Pick<MasterDetailListItem, 'title'> &
  MasterDetailListMetaInput & {
    /** Title is already display-ready from `resolveMasterDetailRowTitle`. */
    pipelineTitle: true
    resolution?: MasterDetailTitleResolution
  }

export function resolveEmbeddedListDisplay<TRow>(input: {
  rowTitle: MasterDetailRowTitleConfig<TRow>
  resolveListMeta?: (ctx: FormEmbeddedMasterDetailMapListItemContext) => MasterDetailListMetaInput
  mapCtx: FormEmbeddedMasterDetailMapListItemContext
  rows: readonly TRow[]
  itemNoun: MasterDetailItemNounTerm
  lastAddedFieldId: string | null
}): EmbeddedListDisplay {
  const rowReady = isEmbeddedFieldArrayRowReady(input.mapCtx.row)
  const row = (rowReady ? input.mapCtx.row : {}) as TRow
  const resolution = resolveMasterDetailRowTitle(input.rowTitle, {
    row,
    index: input.mapCtx.index,
    fieldId: input.mapCtx.field.id,
    rows: input.rows,
    itemNoun: input.itemNoun,
    lastAddedFieldId: input.lastAddedFieldId,
    rowReady,
  })
  const meta = input.resolveListMeta?.(input.mapCtx) ?? {}
  return {
    ...meta,
    title: resolution.displayTitle,
    pipelineTitle: true,
    resolution,
  }
}
