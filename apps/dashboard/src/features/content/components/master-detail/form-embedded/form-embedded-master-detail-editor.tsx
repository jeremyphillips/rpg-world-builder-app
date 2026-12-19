import type { ReactNode, RefObject } from 'react'
import { useCallback } from 'react'
import { buildItemDefaultValues, type FormItem } from '@rpg/ui/form'

import type { Availability, AvailabilityReason } from '@/lib/availability'
import type { EmbeddedArrayResolverFieldInput } from '../../../lib/forms/validation/tabbed-form-resolver-fields'
import type { ContentFormCtx } from '../../../lib/forms/registry/content-form-registry'
import type { FormEmbeddedMasterDetailAccessConfig } from '../../../lib/master-detail/embedded/master-detail-access.types'
import type { MasterDetailItemNounTerm } from '../../../lib/master-detail/master-detail-item-noun'
import { masterDetailItemNounLabel } from '../../../lib/master-detail/master-detail-constants'
import type { EmbeddedMasterDetailRow } from '../../../lib/master-detail/embedded/build-embedded-master-detail-rows'
import type { MasterDetailRowTitleConfig } from '../../../lib/master-detail/metadata/master-detail-row-title'
import type { FormEmbeddedMasterDetailMapListItemContext } from '../../../lib/master-detail/embedded/use-embedded-master-detail-rows'
import {
  useMasterDetailArray,
  type UseMasterDetailArrayResult,
} from '../../../lib/master-detail/field-array/use-master-detail-array'
import { useFormEmbeddedMasterDetailEditorBody } from './internal/use-editor-body'
import { MasterDetailBodyCampaignAccessDialogFields } from './internal/campaign-access-dialog-fields'
import { MasterDetailDeleteDialog } from '../editor/master-detail-delete-dialog'
import { MasterDetailEditorPanel } from '../editor/master-detail-editor-panel'
import { MasterDetailGrid } from '../master-detail-grid'
import {
  MasterDetailListPanel,
  type MasterDetailListGroup,
  type MasterDetailAcquisition,
  type MasterDetailListItem,
  type MasterDetailListPanelProps,
} from '../list/master-detail-list-panel'
import type { FacingHostConfig } from '../../../facing/facing-host-config.types'
import type { MasterDetailItemFieldSections } from '../../../lib/master-detail/detail-body/master-detail-item-field-sections.types'
import type { MasterDetailAvailabilityDialogHost } from '../../../lib/master-detail/availability/master-detail-availability-dialog-host.types'
import type { MasterDetailEditorIdentity } from '../../../lib/master-detail/metadata/master-detail-editor-identity.types'

export type { FormEmbeddedMasterDetailMapListItemContext }

type FormEmbeddedMasterDetailEditorBase = {
  formCtx: ContentFormCtx
  /** Parent form field path, e.g. `traits`, `features`, or `heritage.options`. */
  fieldName: string
  itemFields: FormItem[] | EmbeddedArrayResolverFieldInput
  /** Singular noun vocabulary for delete dialog, empty copy, and overflow actions. */
  itemNoun: MasterDetailItemNounTerm
  /** Visible collection title in the list header. */
  listTitle: string
  /** Accessible name for the list nav — must remain independent from `listTitle`. */
  ariaLabel: string
  addLabel: string
  /** Replaces the default add control (for example a template picker menu). */
  acquisition?: MasterDetailAcquisition
  /** Overrides `editor.handleAdd` for the default icon add control. */
  onAdd?: () => void
  /** Row-specific detail fields. When omitted, every row uses `itemFields`. */
  resolveItemFields?: (row: unknown) => FormItem[]
  /** Leading vs primary detail regions for the shell-owned rhythm stack. */
  resolveFieldSections?: (row: unknown) => MasterDetailItemFieldSections
  /** Prefix for detail `FormItems` ids, e.g. `species-trait`. */
  idPrefix: string
  /**
   * Optional pre-bound editor state. Pass when the parent must coordinate with
   * `useMasterDetailArray` (e.g. level normalization or cancel a pending delete
   * when removing a parent object). When omitted, this component binds its own
   * field array.
   */
  editor?: UseMasterDetailArrayResult
  /**
   * Factory for newly appended rows. When omitted, defaults are derived from
   * `itemFields`. Pass this to seed hidden form state that is not a visible field
   * (for example a discriminator that must still be complete). Ignored when
   * `editor` is provided — that hook already owns its factory.
   */
  makeItemDefaults?: () => Record<string, unknown>
  /** When false, hides detail overflow delete. Defaults to `true`. */
  showDelete?: boolean
  resolveRowReasons?: (ctx: {
    row: unknown
    rowKey: string
    index: number
  }) => readonly AvailabilityReason[]
  /** Override availability dialog fields for a selected row. */
  resolveAvailabilityFormItems?: (ctx: {
    row: unknown
    fieldId: string
    namePrefix: string
  }) => FormItem[] | undefined
  /** Mutually exclusive row access presentation and filtering. */
  access?: FormEmbeddedMasterDetailAccessConfig
  /** Enables drag-to-reorder on the flat list rail; calls `editor.move` on drop. */
  listReorder?: boolean
  /** Optional grouped list rail — row order stays on the field array. */
  resolveListGroups?: (ctx: {
    visibleRows: Array<{ item: MasterDetailListItem; row: unknown; formIndex: number }>
    acquisition?: MasterDetailAcquisition
  }) => MasterDetailListGroup[] | undefined
}

export type FormEmbeddedMasterDetailEditorProps<TRow = Record<string, unknown>> =
  FormEmbeddedMasterDetailEditorBase & {
    rowTitle: MasterDetailRowTitleConfig<TRow>
    /** Primary (and optional leading) regions for the shell-owned detail body. */
    resolveFieldSections: (row: unknown) => MasterDetailItemFieldSections
    /** Canonical player-facing preview — requires `rowTitle` on structured facing hosts. */
    facing?: FacingHostConfig
  }

interface FormEmbeddedMasterDetailEditorBodyProps<TRow = Record<string, unknown>> extends Omit<
  FormEmbeddedMasterDetailEditorProps<TRow>,
  'editor' | 'makeItemDefaults'
> {
  editor: UseMasterDetailArrayResult
}

function embeddedCampaignAccessDialog(input: {
  access: FormEmbeddedMasterDetailAccessConfig | undefined
  formCtx: ContentFormCtx
  fieldName: string
  idPrefix: string
  selectedRow: EmbeddedMasterDetailRow | undefined
  dialogRef: RefObject<HTMLDivElement | null>
  enableIntentRef?: RefObject<boolean>
}): ReactNode {
  if (input.access?.kind !== 'campaignAccess' || !input.selectedRow) return null
  return (
    <MasterDetailBodyCampaignAccessDialogFields
      access={input.access}
      formCtx={input.formCtx}
      fieldName={input.fieldName}
      idPrefix={input.idPrefix}
      selectedRow={input.selectedRow}
      dialogRef={input.dialogRef}
      enableIntentRef={input.enableIntentRef}
    />
  )
}

function FormEmbeddedMasterDetailEditorBody<TRow = Record<string, unknown>>({
  listTitle,
  ariaLabel,
  addLabel,
  onAdd,
  ...props
}: FormEmbeddedMasterDetailEditorBodyProps<TRow>) {
  const { facing, ...bodyProps } = props
  const body = useFormEmbeddedMasterDetailEditorBody(
    bodyProps as Parameters<typeof useFormEmbeddedMasterDetailEditorBody>[0],
  )
  const campaignAccessDialog = embeddedCampaignAccessDialog({
    access: props.access,
    formCtx: body.formCtx,
    fieldName: body.fieldName,
    idPrefix: body.idPrefix,
    selectedRow: body.rows.selectedRow,
    dialogRef: body.rows.availabilityDialogRef,
    enableIntentRef: body.rows.accessDialogEnableIntentRef,
  })

  return (
    <EmbeddedMasterDetailLayout
      listItems={body.listItems}
      listGroups={body.listGroups}
      selectedItemId={body.isSelectedRowVisible ? body.rows.selectedDomainId : null}
      listTitle={listTitle}
      ariaLabel={ariaLabel}
      addLabel={addLabel}
      itemNoun={body.itemNoun}
      countSupplement={body.access ? body.collection.countSupplement : undefined}
      invalidItemCount={body.invalidItemCount}
      onSelectItem={body.handleSelectItem}
      acquisition={body.acquisition}
      onAdd={onAdd ?? body.editor.handleAdd}
      editor={body.editor}
      itemFields={body.detailFields}
      fieldName={body.fieldName}
      idPrefix={body.idPrefix}
      showSelectedDetail={body.isSelectedRowVisible}
      selectedIdentity={body.selectedIdentity}
      campaignId={body.formCtx.campaignId}
      rowAvailability={body.rows.selectedRowAvailability}
      availabilityDialogHost={body.rows.availabilityDialogHost}
      availabilityDialogRef={body.rows.availabilityDialogRef}
      onDuplicate={body.rows.selectedRow ? body.handleDuplicate : undefined}
      onListMove={body.onListMove}
      deleteOpen={body.editor.deleteIndex !== null}
      deleteName={body.rows.deleteName}
      onCancelDelete={body.editor.cancelRemove}
      onConfirmDelete={body.editor.confirmRemove}
      campaignAccessDialog={campaignAccessDialog}
      facing={facing}
      detailFieldSections={body.detailFieldSections}
    />
  )
}

function EmbeddedMasterDetailLayout({
  campaignAccessDialog,
  deleteOpen,
  deleteName,
  itemNoun,
  onCancelDelete,
  onConfirmDelete,
  listItems,
  listGroups,
  selectedItemId,
  listTitle,
  ariaLabel,
  addLabel,
  countSupplement,
  invalidItemCount,
  onSelectItem,
  acquisition,
  onAdd,
  editor,
  itemFields,
  fieldName,
  idPrefix,
  showSelectedDetail,
  selectedIdentity,
  campaignId,
  rowAvailability,
  availabilityDialogHost,
  availabilityDialogRef,
  onDuplicate,
  onListMove,
  facing,
  detailFieldSections,
}: {
  campaignAccessDialog: ReactNode
  deleteOpen: boolean
  deleteName: string
  itemNoun: MasterDetailItemNounTerm
  onCancelDelete: () => void
  onConfirmDelete: () => void
  listItems: MasterDetailListItem[]
  listGroups?: MasterDetailListGroup[]
  selectedItemId: string | null
  listTitle?: string
  ariaLabel: string
  addLabel: string
  countSupplement?: MasterDetailListPanelProps['countSupplement']
  invalidItemCount: number
  onSelectItem: (id: string) => void
  acquisition?: MasterDetailAcquisition
  onAdd: () => void
  editor: UseMasterDetailArrayResult
  itemFields: FormItem[]
  fieldName: string
  idPrefix: string
  showSelectedDetail: boolean
  selectedIdentity?: MasterDetailEditorIdentity
  campaignId?: string
  rowAvailability?: Availability
  availabilityDialogHost?: MasterDetailAvailabilityDialogHost
  availabilityDialogRef?: RefObject<HTMLDivElement | null>
  onDuplicate?: () => void
  onListMove?: (from: number, to: number) => void
  facing?: FacingHostConfig
  detailFieldSections?: MasterDetailItemFieldSections
}) {
  const grid = (
    <MasterDetailGrid>
      <MasterDetailListPanel
        items={listGroups ? undefined : listItems}
        groups={listGroups}
        selectedItemId={selectedItemId}
        listTitle={listGroups ? undefined : listTitle}
        ariaLabel={ariaLabel}
        addLabel={addLabel}
        itemNoun={itemNoun}
        countSupplement={countSupplement}
        invalidItemCount={invalidItemCount}
        onSelectItem={onSelectItem}
        onListMove={onListMove}
        {...(acquisition ? { acquisition } : { onAdd })}
      />
      <MasterDetailEditorPanel
        editor={editor}
        itemFields={itemFields}
        fieldName={fieldName}
        idPrefix={idPrefix}
        itemNoun={itemNoun}
        showSelectedDetail={showSelectedDetail}
        selectedIdentity={selectedIdentity}
        campaignId={campaignId}
        rowAvailability={rowAvailability}
        availabilityDialogHost={availabilityDialogHost}
        availabilityDialogRef={availabilityDialogRef}
        onDuplicate={onDuplicate}
        facing={facing}
        fieldSections={detailFieldSections}
      />
    </MasterDetailGrid>
  )
  const deleteDialog = (
    <MasterDetailDeleteDialog
      open={deleteOpen}
      itemNoun={masterDetailItemNounLabel(itemNoun)}
      itemName={deleteName}
      onOpenChange={(open) => {
        if (!open) onCancelDelete()
      }}
      onConfirm={onConfirmDelete}
    />
  )
  return (
    <>
      {grid}
      {campaignAccessDialog}
      {deleteDialog}
    </>
  )
}

function FormEmbeddedMasterDetailEditorWithHook<TRow = Record<string, unknown>>({
  makeItemDefaults: makeItemDefaultsProp,
  ...props
}: Omit<FormEmbeddedMasterDetailEditorProps<TRow>, 'editor'>) {
  const makeItemDefaults = useCallback(
    () =>
      makeItemDefaultsProp?.() ??
      buildItemDefaultValues(Array.isArray(props.itemFields) ? props.itemFields : []),
    [makeItemDefaultsProp, props.itemFields],
  )
  const editor = useMasterDetailArray(props.fieldName, makeItemDefaults)
  return <FormEmbeddedMasterDetailEditorBody<TRow> {...props} editor={editor} />
}

/**
 * Master-detail editor for an embedded parent-form field array: list on the
 * left, selected row `FormItems` on the right, shared delete-confirm flow.
 */
export function FormEmbeddedMasterDetailEditor<TRow = Record<string, unknown>>({
  editor,
  makeItemDefaults,
  ...props
}: FormEmbeddedMasterDetailEditorProps<TRow>) {
  if (editor) {
    return <FormEmbeddedMasterDetailEditorBody<TRow> {...props} editor={editor} />
  }
  return (
    <FormEmbeddedMasterDetailEditorWithHook<TRow> makeItemDefaults={makeItemDefaults} {...props} />
  )
}
