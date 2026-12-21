import type { ReactNode } from 'react'

import { MasterDetailDetailFormScope } from '../../../lib/master-detail/detail-body/master-detail-detail-form-scope'
import { MASTER_DETAIL_ROW_MENU_EXTENSIONS_NONE } from '../../../lib/master-detail/availability/master-detail-row-menu-extensions.types'
import type { MasterDetailRowMenuExtensions } from '../../../lib/master-detail/availability/master-detail-row-menu-extensions.types'
import type { MasterDetailItemNounTerm } from '../../../lib/master-detail/master-detail-item-noun'
import {
  MasterDetailEditorShell,
  type MasterDetailEditorIdentity,
} from '../editor/master-detail-editor-shell'
import { MasterDetailGrid } from '../master-detail-grid'
import {
  MasterDetailListPanel,
  type MasterDetailListItem,
  type MasterDetailListPanelProps,
} from '../list/master-detail-list-panel'

export type { MasterDetailEditorIdentity }

export interface NestedResourceMasterDetailEditorProps {
  items: MasterDetailListItem[]
  selectedRowId: string | null
  onSelectRow: (rowId: string) => void
  onAdd: () => void
  listTitle: string
  ariaLabel: string
  addLabel: string
  itemNoun: MasterDetailItemNounTerm
  countSupplement?: MasterDetailListPanelProps['countSupplement']
  selectedIdentity?: MasterDetailEditorIdentity
  onDelete?: () => void
  onDuplicate?: () => void
  rowMenuExtensions?: MasterDetailRowMenuExtensions
  invalidItemCount?: number
  renderDetail: (ctx: { rowId: string; renderShell: (body: ReactNode) => ReactNode }) => ReactNode
  deleteDialog?: ReactNode
}

/**
 * Master-detail editor for independently persisted nested API resources: list on
 * the left, domain-owned detail body on the right. Does not fetch, mutate, save,
 * or bind to react-hook-form field arrays.
 */
export function NestedResourceMasterDetailEditor({
  items,
  selectedRowId,
  onSelectRow,
  onAdd,
  listTitle,
  ariaLabel,
  addLabel,
  itemNoun,
  countSupplement,
  selectedIdentity,
  onDelete,
  onDuplicate,
  rowMenuExtensions = MASTER_DETAIL_ROW_MENU_EXTENSIONS_NONE,
  invalidItemCount,
  renderDetail,
  deleteDialog,
}: NestedResourceMasterDetailEditorProps) {
  const detailColumn =
    selectedRowId && selectedIdentity ? (
      renderDetail({
        rowId: selectedRowId,
        renderShell: (body) => (
          <MasterDetailEditorShell
            itemNoun={itemNoun}
            selectedIdentity={selectedIdentity}
            namePrefix=""
            selectedFieldId={selectedRowId}
            onDelete={onDelete}
            onDuplicate={onDuplicate}
            rowMenuExtensions={rowMenuExtensions}
          >
            <MasterDetailDetailFormScope>{body}</MasterDetailDetailFormScope>
          </MasterDetailEditorShell>
        ),
      })
    ) : (
      <MasterDetailEditorShell itemNoun={itemNoun} />
    )

  const masterDetailGrid = (
    <MasterDetailGrid>
      <MasterDetailListPanel
        items={items}
        selectedItemId={selectedRowId}
        listTitle={listTitle}
        ariaLabel={ariaLabel}
        addLabel={addLabel}
        itemNoun={itemNoun}
        onAdd={onAdd}
        onSelectItem={onSelectRow}
        countSupplement={countSupplement}
        invalidItemCount={invalidItemCount}
      />
      {detailColumn}
    </MasterDetailGrid>
  )

  return (
    <>
      {masterDetailGrid}
      {deleteDialog}
    </>
  )
}
