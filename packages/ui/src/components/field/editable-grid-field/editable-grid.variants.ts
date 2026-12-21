import {
  UI_TABLE_COMPACT_CELL_CLASS,
  UI_TABLE_COMPACT_COL_HEAD_CLASS,
  UI_TABLE_COMPACT_COL_HEAD_INNER_CLASS,
  UI_TABLE_COMPACT_STICKY_CELL_CLASS,
  UI_TABLE_COMPACT_STICKY_HEAD_CLASS,
} from '../../data-table/table-compact.styles'

/** Fixed-layout table — width comes from column cells; caption below the grid. */
export const editableGridTableVariants = 'ui-table ui-table--fixed w-auto'

export const editableGridStickyHeaderVariants = UI_TABLE_COMPACT_STICKY_HEAD_CLASS

export const editableGridStickyCellVariants = UI_TABLE_COMPACT_STICKY_CELL_CLASS

export const editableGridDataCellVariants = UI_TABLE_COMPACT_CELL_CLASS

export const editableGridHeaderCellVariants = UI_TABLE_COMPACT_COL_HEAD_CLASS

export const editableGridColumnHeaderVariants = UI_TABLE_COMPACT_COL_HEAD_INNER_CLASS

/** Fills the fixed-width table cell without growing the column. */
export const editableGridControlVariants = 'w-full min-w-0'
