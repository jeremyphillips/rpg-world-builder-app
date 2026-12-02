import type { MasterDetailListItem } from './master-detail-list-item.types'
import type { EmbeddedMasterDetailRow } from './build-embedded-master-detail-rows'

export type MasterDetailSectionGroup = {
  id: string
  title: string
  items: ReadonlyArray<{ id: string }>
}

function omitSectionFromMeta(item: MasterDetailListItem): MasterDetailListItem {
  if (!item.meta?.sectionId && !item.meta?.sectionLabel) return item
  const { sectionId: _sectionId, sectionLabel: _sectionLabel, ...meta } = item.meta
  return { ...item, meta }
}

/** Applies configured list group section ids onto row meta for detail captions. */
export function assignMasterDetailSectionLabels(
  rows: readonly EmbeddedMasterDetailRow[],
  groups: readonly MasterDetailSectionGroup[] | undefined,
): readonly EmbeddedMasterDetailRow[] {
  if (!groups) return rows
  if (groups.length <= 1) {
    return rows.map((row) => ({
      ...row,
      item: omitSectionFromMeta(row.item),
    }))
  }
  const sectionIdByItemId = new Map<string, string>()
  for (const group of groups) {
    for (const item of group.items) {
      sectionIdByItemId.set(item.id, group.id)
    }
  }
  return rows.map((row) => {
    const sectionId = sectionIdByItemId.get(row.item.id)
    if (!sectionId) {
      return { ...row, item: omitSectionFromMeta(row.item) }
    }
    if (row.item.meta?.sectionId === sectionId && !row.item.meta?.sectionLabel) return row
    const baseMeta = omitSectionFromMeta(row.item).meta ?? {
      provenance: 'homebrew' as const,
      persistence: 'new' as const,
    }
    return {
      ...row,
      item: {
        ...row.item,
        meta: {
          ...baseMeta,
          sectionId,
        },
      },
    }
  })
}
