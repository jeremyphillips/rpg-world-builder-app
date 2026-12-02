import { useCallback, useMemo } from 'react'
import type { FormItem } from '@rpg/ui/form'

import { duplicateMasterDetailRow } from '../../lib/master-detail/duplicate-master-detail-row'
import { countMasterDetailRowsWithIssues } from '../../lib/master-detail/master-detail-row-validation'
import type { EmbeddedMasterDetailRow } from '../../lib/master-detail/build-embedded-master-detail-rows'
import type { MasterDetailListItem } from '../../lib/master-detail/master-detail-list-item.types'
import { useEmbeddedMasterDetailRows } from '../../lib/master-detail/use-embedded-master-detail-rows'
import { useMasterDetailCollectionAvailability } from '../../lib/master-detail/use-master-detail-collection-availability'
import type { UseMasterDetailArrayResult } from '../../lib/master-detail/use-master-detail-array'
import type { MasterDetailListGroup } from './master-detail-list-panel'
import type { MasterDetailItemFieldSections } from './master-detail-detail-body'
import type { FormEmbeddedMasterDetailEditorProps } from './form-embedded-master-detail-editor'

type EditorBodyInput<TRow> = Omit<
  FormEmbeddedMasterDetailEditorProps<TRow>,
  'editor' | 'makeItemDefaults'
> & {
  editor: UseMasterDetailArrayResult
}

function resolveEmbeddedDetailFields(
  itemFields: EditorBodyInput<unknown>['itemFields'],
  resolveItemFields: ((row: unknown) => FormItem[]) | undefined,
  selectedRow: EmbeddedMasterDetailRow | undefined,
  rowAt: (index: number) => unknown,
): FormItem[] {
  if (!resolveItemFields) {
    return Array.isArray(itemFields) ? itemFields : []
  }
  return selectedRow ? resolveItemFields(rowAt(selectedRow.formIndex)) : []
}

function omitSectionLabel(item: MasterDetailListItem): MasterDetailListItem {
  if (!item.meta?.sectionLabel) return item
  const { sectionLabel: _sectionLabel, ...meta } = item.meta
  return { ...item, meta }
}

function applyGroupedSectionLabels(
  rows: readonly EmbeddedMasterDetailRow[],
  listGroups: MasterDetailListGroup[] | undefined,
): readonly EmbeddedMasterDetailRow[] {
  if (!listGroups) return rows
  if (listGroups.length <= 1) {
    return rows.map((row) => ({
      ...row,
      item: omitSectionLabel(row.item),
    }))
  }
  const sectionByItemId = new Map<string, string>()
  for (const group of listGroups) {
    for (const item of group.items) {
      sectionByItemId.set(item.id, group.title)
    }
  }
  return rows.map((row) => {
    const sectionLabel = sectionByItemId.get(row.item.id)
    if (!sectionLabel) return { ...row, item: omitSectionLabel(row.item) }
    if (row.item.meta?.sectionLabel === sectionLabel) return row
    return {
      ...row,
      item: {
        ...row.item,
        meta: { ...row.item.meta!, sectionLabel },
      },
    }
  })
}

export function useFormEmbeddedMasterDetailEditorBody<TRow = Record<string, unknown>>(
  input: EditorBodyInput<TRow>,
) {
  const {
    formCtx,
    fieldName,
    itemFields,
    itemNoun,
    acquisition: acquisitionProp,
    resolveItemFields,
    resolveFieldSections,
    idPrefix,
    editor,
    access,
    listReorder = false,
    resolveListGroups,
    rowTitle,
    resolveListMeta,
  } = input

  const rows = useEmbeddedMasterDetailRows<TRow>({
    formCtx,
    fieldName,
    editor,
    itemFields,
    itemNoun,
    access,
    resolveRowReasons: input.resolveRowReasons,
    resolveAvailabilityFormItems: input.resolveAvailabilityFormItems,
    showDelete: input.showDelete,
    rowTitle,
    resolveListMeta,
  })

  const availabilityItems = useMemo(
    () => (access ? rows.allRows.map((row) => row.availability) : []),
    [access, rows.allRows],
  )

  const handleAvailabilitySelectionChange = useCallback(
    (rowId: string) => {
      const row = rows.allRows.find((entry) => entry.item.id === rowId)
      if (row) editor.select(row.formIndex)
    },
    [editor, rows.allRows],
  )

  const collection = useMasterDetailCollectionAvailability({
    items: availabilityItems,
    selectedId: access ? rows.selectedDomainId : null,
    onSelectedIdChange: access ? handleAvailabilitySelectionChange : undefined,
  })

  const visibleRows = useMemo(() => {
    if (!access) return rows.allRows
    const visibleIds = new Set(collection.visibleItems.map((item) => item.rowId))
    return rows.allRows.filter((row) => visibleIds.has(row.item.id))
  }, [access, collection.visibleItems, rows.allRows])

  const listGroups = useMemo((): MasterDetailListGroup[] | undefined => {
    if (!resolveListGroups) return undefined
    return resolveListGroups({
      visibleRows: visibleRows.map((row) => ({
        item: row.item,
        row: rows.rowAt(row.formIndex),
        formIndex: row.formIndex,
      })),
      acquisition: acquisitionProp,
    })
  }, [acquisitionProp, resolveListGroups, rows, visibleRows])

  const captionRows = useMemo(
    () => applyGroupedSectionLabels(visibleRows, listGroups),
    [listGroups, visibleRows],
  )

  const listItems = useMemo(() => captionRows.map((row) => row.item), [captionRows])

  const selectedIdentity = useMemo(() => {
    if (!rows.selectedIdentity || !rows.selectedRow) return rows.selectedIdentity
    const captionRow = captionRows.find((row) => row.fieldId === rows.selectedRow!.fieldId)
    if (!captionRow) return rows.selectedIdentity
    return { ...rows.selectedIdentity, meta: captionRow.item.meta }
  }, [captionRows, rows.selectedIdentity, rows.selectedRow])

  const invalidItemCount = useMemo(
    () => countMasterDetailRowsWithIssues(rows.allRows, rows.showRowBadges),
    [rows.allRows, rows.showRowBadges],
  )

  const isSelectedRowVisible = access
    ? collection.isSelectedVisible
    : rows.selectedDomainId !== null

  const handleSelectItem = useCallback(
    (id: string) => {
      const row = captionRows.find((entry) => entry.item.id === id)
      if (row) editor.select(row.formIndex)
    },
    [captionRows, editor],
  )

  const handleListMove = useCallback(
    (from: number, to: number) => {
      editor.move(from, to)
    },
    [editor],
  )

  const handleDuplicate = useCallback(() => {
    if (!rows.selectedRow) return
    const copy = duplicateMasterDetailRow(rows.rowAt(rows.selectedRow.formIndex))
    if (copy) editor.appendRow(copy)
  }, [editor, rows])

  const detailFields = resolveEmbeddedDetailFields(
    itemFields,
    resolveItemFields,
    rows.selectedRow,
    rows.rowAt,
  )

  const detailFieldSections = useMemo((): MasterDetailItemFieldSections | undefined => {
    if (!resolveFieldSections || !rows.selectedRow) return undefined
    const row = rows.rowAt(rows.selectedRow.formIndex)
    const sections = resolveFieldSections(row)
    const titleField = rows.selectedIdentity?.inlineTitle?.field
    if (titleField) {
      const omitTitle = (items: FormItem[]) =>
        items.filter((item) => !('name' in item) || item.name !== titleField)
      return {
        leading: sections.leading?.length ? omitTitle([...sections.leading]) : sections.leading,
        primary: omitTitle([...sections.primary]),
      }
    }
    return sections
  }, [resolveFieldSections, rows])

  const acquisition = acquisitionProp

  return {
    rows,
    listItems,
    listGroups,
    invalidItemCount,
    isSelectedRowVisible,
    handleSelectItem,
    onListMove: listReorder ? handleListMove : undefined,
    handleDuplicate,
    selectedIdentity,
    detailFields,
    detailFieldSections,
    acquisition,
    formCtx,
    fieldName,
    idPrefix,
    itemNoun,
    editor,
    access,
    collection,
  }
}
