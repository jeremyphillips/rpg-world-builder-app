import type { ReactNode } from 'react'

import type { DetailOverflowMenuEntry } from '../../../lib/detail/detail-overflow-actions'
import { MasterDetailDetailFormScope } from '../../../lib/master-detail/detail-body/master-detail-detail-form-scope'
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
  overflowActions?: readonly DetailOverflowMenuEntry[]
  invalidItemCount?: number
  renderDetail: (ctx: { rowId: string }) => ReactNode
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
  overflowActions,
  invalidItemCount,
  renderDetail,
  deleteDialog,
}: NestedResourceMasterDetailEditorProps) {
  const detailColumn =
    selectedRowId && selectedIdentity ? (
      <MasterDetailEditorShell
        itemNoun={itemNoun}
        selectedIdentity={selectedIdentity}
        onDelete={onDelete}
        onDuplicate={onDuplicate}
        overflowActions={overflowActions}
      >
        <MasterDetailDetailFormScope>
          {renderDetail({ rowId: selectedRowId })}
        </MasterDetailDetailFormScope>
      </MasterDetailEditorShell>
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
