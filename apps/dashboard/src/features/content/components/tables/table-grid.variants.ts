/** Compact column width for sticky row headers (~70px) — matches editable-grid. */
const TABLE_GRID_COMPACT_COL = 'w-[70px] max-w-[70px]'

const tableGridTableBaseClasses = 'ui-table ui-table--fixed w-full'

/** Default table shell — full width; parent scroll wrapper owns overflow. */
export const tableGridTableClasses = tableGridTableBaseClasses

/** Embedded preview tables stretch to the preview pane width. */
export const tableGridEmbeddedTableClasses = tableGridTableBaseClasses

export const tableGridHeaderCellClasses = 'text-center font-medium'
export const tableGridRowHeaderCellClasses = `sticky left-0 z-10 ${TABLE_GRID_COMPACT_COL} bg-background px-2 text-center font-medium text-foreground shadow-[1px_0_0_0_var(--border)]`
export const tableGridRowHeaderHeaderClasses = `sticky left-0 z-20 ${TABLE_GRID_COMPACT_COL} bg-background px-2 text-center font-semibold text-foreground shadow-[1px_0_0_0_var(--border)]`
export const tableGridValueCellClasses = `${TABLE_GRID_COMPACT_COL} p-2 text-center`
export const tableGridEmptyBodyCellClasses = 'py-6 text-center text-style-supporting'
