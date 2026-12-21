import { useCallback, useMemo } from 'react'
import type { FormItem } from '@rpg/ui/form'

import { duplicateMasterDetailRow } from '../../../../lib/master-detail/field-array/duplicate-master-detail-row'
import { countMasterDetailRowsWithIssues } from '../../../../lib/master-detail/master-detail-row-validation'
import type { EmbeddedMasterDetailRow } from '../../../../lib/master-detail/embedded/build-embedded-master-detail-rows'
import { useEmbeddedMasterDetailRows } from '../../../../lib/master-detail/embedded/use-embedded-master-detail-rows'
import { useMasterDetailCollectionAvailability } from '../../../../lib/master-detail/collection-availability/use-master-detail-collection-availability'
import type { UseMasterDetailArrayResult } from '../../../../lib/master-detail/field-array/use-master-detail-array'
import { assignMasterDetailSectionLabels } from '../../../../lib/master-detail/metadata/assign-master-detail-section-labels'
import type { MasterDetailListGroup } from '../../list/master-detail-list-panel'
import type { MasterDetailItemFieldSections } from '../../../../lib/master-detail/detail-body/master-detail-item-field-sections.types'
import type { FormEmbeddedMasterDetailEditorProps } from '../form-embedded-master-detail-editor'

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
  } = input

  const rows = useEmbeddedMasterDetailRows<TRow>({
    formCtx,
    fieldName,
    idPrefix,
    editor,
    itemFields,
    itemNoun,
    access,
    resolveRowReasons: input.resolveRowReasons,
    resolveAvailabilityFormItems: input.resolveAvailabilityFormItems,
    showDelete: input.showDelete,
    rowTitle,
  })

  const availabilityItems = useMemo(
    () => (access ? rows.allRows.map((row) => row.availability) : []),
    [access, rows.allRows],
  )

  const handleAvailabilitySelectionChange = useCallback(
    (rowId: string | null) => {
      if (!rowId) return
      const row = rows.allRows.find((entry) => entry.item.id === rowId)
      if (row) editor.select(row.formIndex)
    },
    [editor, rows.allRows],
  )

  const panelVisibilitySession = useMemo(
    () =>
      access
        ? {
            scopeKey: `${input.formCtx.entityId ?? 'draft'}:${fieldName}`,
            resetEpoch: input.formCtx.masterDetailVisibilityResetEpoch ?? 0,
          }
        : undefined,
    [access, fieldName, input.formCtx.entityId, input.formCtx.masterDetailVisibilityResetEpoch],
  )

  const collection = useMasterDetailCollectionAvailability({
    items: availabilityItems,
    selectedId: access ? rows.selectedDomainId : null,
    onSelectedIdChange: access ? handleAvailabilitySelectionChange : undefined,
    panelVisibilitySession,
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
    () => assignMasterDetailSectionLabels(visibleRows, listGroups),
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
