import { useCallback, useMemo, useRef } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import type { FormItem } from '@rpg/ui/form'

import type { EmbeddedArrayResolverFieldInput } from '../../forms/validation/tabbed-form-resolver-fields'

import type { Availability, AvailabilityReason } from '@/lib/availability'
import { openCampaignAvailabilityDialog } from '../../campaign-access/open-campaign-availability-dialog.lib'
import type { ContentFormCtx } from '../../forms/registry/content-form-registry'
import {
  buildEmbeddedMasterDetailRows,
  findEmbeddedMasterDetailRowByFieldId,
} from './build-embedded-master-detail-rows'
import { buildSelectedMasterDetailIdentity } from './build-selected-master-detail-identity'
import {
  buildEmbeddedFieldArrayRowSnapshot,
  resolveEmbeddedAvailabilityFormItems,
} from './resolve-embedded-field-array-row'
import type { FormEmbeddedMasterDetailAccessConfig } from './master-detail-access.types'
import { buildMasterDetailAvailabilityFormFields } from './master-detail-availability-form-fields'
import { useMasterDetailRowValidation } from '../master-detail-row-validation'
import type { MasterDetailItemNounTerm } from '../master-detail-item-noun'
import type { UseMasterDetailArrayResult } from '../field-array/use-master-detail-array'
import type { MasterDetailEditorIdentity } from '../metadata/master-detail-editor-identity.types'
import { resolveEmbeddedListDisplay } from './resolve-embedded-list-display'
import type { MasterDetailRowTitleConfig } from '../metadata/master-detail-row-title'

export interface FormEmbeddedMasterDetailMapListItemContext {
  field: { id: string }
  index: number
  row: unknown
  entityCatalogLayer: ContentFormCtx['entityCatalogLayer']
  getRowIssueCount: (index: number) => number
}

interface UseEmbeddedMasterDetailRowsBase {
  formCtx: ContentFormCtx
  fieldName: string
  editor: UseMasterDetailArrayResult
  itemFields: FormItem[] | EmbeddedArrayResolverFieldInput
  itemNoun: MasterDetailItemNounTerm
  access?: FormEmbeddedMasterDetailAccessConfig
  resolveRowReasons?: (ctx: {
    row: unknown
    rowKey: string
    index: number
  }) => readonly AvailabilityReason[]
  resolveAvailabilityFormItems?: (ctx: {
    row: unknown
    fieldId: string
    namePrefix: string
  }) => FormItem[] | undefined
  /** When set, replaces presentation-path issue counts for heterogeneous rows. */
  resolveRowIssueCount?: (index: number) => number
  showDelete?: boolean
}

export type UseEmbeddedMasterDetailRowsParams<TRow = Record<string, unknown>> =
  UseEmbeddedMasterDetailRowsBase & {
    rowTitle: MasterDetailRowTitleConfig<TRow>
  }

export function useEmbeddedMasterDetailRows<TRow = Record<string, unknown>>({
  formCtx,
  fieldName,
  editor,
  itemFields,
  itemNoun,
  rowTitle,
  access,
  resolveRowReasons,
  resolveAvailabilityFormItems,
  resolveRowIssueCount,
  showDelete = true,
}: UseEmbeddedMasterDetailRowsParams<TRow>) {
  const { getValues } = useFormContext()
  const watched = useWatch({ name: fieldName }) as unknown[] | undefined
  const fieldCount = editor.fields.length
  // Live rows are read during render. `useWatch` refreshes this render; `getValues`
  // supplies keys the watch payload can omit. Do not memoize that result — a stable
  // watch reference would keep a stale row for availability and list decisions.
  const liveRows = buildEmbeddedFieldArrayRowSnapshot<TRow>(
    fieldName,
    fieldCount,
    getValues,
    watched,
  )
  const availabilityDialogRef = useRef<HTMLDivElement>(null)
  const persistedRowIds = useMemo(() => {
    const ids = formCtx.persistedIdentityRowIdsByPath?.[fieldName]
    return ids?.length ? new Set(ids) : undefined
  }, [formCtx.persistedIdentityRowIdsByPath, fieldName])
  const systemOriginRowIds = useMemo(() => {
    const ids = formCtx.embeddedSystemOriginRowIds?.[fieldName]
    return ids?.length ? new Set(ids) : undefined
  }, [formCtx.embeddedSystemOriginRowIds, fieldName])

  const validation = useMasterDetailRowValidation(fieldName, itemFields)
  const { getRowHeaderIssues } = validation
  const getRowIssueCount = resolveRowIssueCount ?? validation.getRowIssueCount
  const showRowBadges = resolveRowIssueCount ? true : validation.showRowBadges

  const resolveListDisplay = useCallback(
    (mapCtx: FormEmbeddedMasterDetailMapListItemContext) =>
      resolveEmbeddedListDisplay({
        rowTitle,
        mapCtx,
        rows: liveRows,
        itemNoun,
        lastAddedFieldId: editor.lastAddedFieldId,
      }),
    [editor.lastAddedFieldId, itemNoun, rowTitle, liveRows],
  )

  const allRows = useMemo(
    () =>
      buildEmbeddedMasterDetailRows({
        fields: editor.fields,
        rows: liveRows,
        formCtx,
        itemNoun,
        showDelete,
        access,
        resolveListDisplay,
        getRowIssueCount,
        persistedRowIds,
        systemOriginRowIds,
        resolveRowReasons,
      }),
    [
      access,
      editor.fields,
      formCtx,
      getRowIssueCount,
      itemNoun,
      resolveListDisplay,
      resolveRowReasons,
      persistedRowIds,
      systemOriginRowIds,
      showDelete,
      liveRows,
    ],
  )

  const selectedRow = useMemo(
    () => findEmbeddedMasterDetailRowByFieldId(allRows, editor.selectedFieldId),
    [allRows, editor.selectedFieldId],
  )

  const selectedDomainId = selectedRow?.item.id ?? null

  const selectedRowAvailability = useMemo((): Availability | undefined => {
    if (!selectedRow || !resolveRowReasons) return undefined
    const row = liveRows[selectedRow.formIndex]
    const extraReasons =
      resolveRowReasons({
        row,
        rowKey: selectedRow.item.id,
        index: selectedRow.formIndex,
      }) ?? []
    if (extraReasons.length === 0) return undefined
    return { status: 'inactive', reasons: [...extraReasons] }
  }, [resolveRowReasons, liveRows, selectedRow])

  const openAvailabilityDialogForSelectedRow = useCallback(() => {
    const dialog = availabilityDialogRef.current
    if (dialog) openCampaignAvailabilityDialog(dialog)
  }, [])

  const availabilityDialogOpener = openAvailabilityDialogForSelectedRow
  const lastAddedFieldId = editor.lastAddedFieldId

  const selectedIdentity = ((): MasterDetailEditorIdentity | undefined => {
    if (!selectedRow) return undefined
    const row = liveRows[selectedRow.formIndex]
    const listDisplay = resolveListDisplay({
      field: { id: selectedRow.fieldId },
      index: selectedRow.formIndex,
      row,
      entityCatalogLayer: formCtx.entityCatalogLayer,
      getRowIssueCount,
    })
    // eslint-disable-next-line react-hooks/refs -- availability opens from a user gesture, not during render.
    return buildSelectedMasterDetailIdentity({
      selectedRow,
      row,
      listDisplay,
      issueCount: showRowBadges ? (selectedRow.item.issueCount ?? 0) : 0,
      headerIssues: getRowHeaderIssues(selectedRow.formIndex),
      availability: access ? selectedRow.availability : undefined,
      onAvailabilityChange: access ? availabilityDialogOpener : undefined,
      lastAddedFieldId,
    })
  })()

  const availabilityFormItems = ((): FormItem[] | undefined => {
    if (!access || !selectedRow || access.kind !== 'availability') return undefined
    const namePrefix = `${fieldName}.${selectedRow.formIndex}`
    const row = liveRows[selectedRow.formIndex]
    return resolveEmbeddedAvailabilityFormItems({
      hasSpecializer: resolveAvailabilityFormItems != null,
      row,
      specialize: () =>
        resolveAvailabilityFormItems?.({
          row,
          fieldId: selectedRow.fieldId,
          namePrefix,
        }),
      generic: () => buildMasterDetailAvailabilityFormFields(selectedRow.fieldId),
    })
  })()

  const availabilityNamePrefix = useMemo(() => {
    if (!access || !selectedRow || access.kind !== 'availability') return undefined
    return `${fieldName}.${selectedRow.formIndex}`
  }, [access, fieldName, selectedRow])

  const deleteName = useMemo(() => {
    if (editor.deleteIndex === null) return ''
    const mapCtx = {
      field: editor.fields[editor.deleteIndex]!,
      index: editor.deleteIndex,
      row: liveRows[editor.deleteIndex],
      entityCatalogLayer: formCtx.entityCatalogLayer,
      getRowIssueCount,
    }
    const listDisplay = resolveListDisplay(mapCtx)
    return listDisplay.title
  }, [
    editor.deleteIndex,
    editor.fields,
    formCtx.entityCatalogLayer,
    getRowIssueCount,
    itemNoun,
    resolveListDisplay,
    liveRows,
  ])

  const rowAt = (index: number) => liveRows[index]

  return {
    rowAt,
    allRows,
    selectedRow,
    selectedDomainId,
    selectedIdentity,
    selectedRowAvailability,
    availabilityFormItems,
    availabilityNamePrefix,
    availabilityDialogRef,
    deleteName,
    showRowBadges,
  }
}
