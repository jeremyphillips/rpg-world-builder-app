import {
  UI_TABLE_COMPACT_CELL_CLASS,
  UI_TABLE_COMPACT_HEAD_BAND_CLASS,
  UI_TABLE_COMPACT_READ_ONLY_FRAME_CLASS,
  UI_TABLE_COMPACT_READ_ONLY_HOST_CLASS,
  UI_TABLE_COMPACT_STICKY_CELL_CLASS,
  UI_TABLE_COMPACT_STICKY_HEAD_CLASS,
} from '@rpg/ui'

const tableGridTableBaseClasses = `ui-table ui-table--fixed w-full ${UI_TABLE_COMPACT_READ_ONLY_HOST_CLASS}`

/** Default table shell — full width; parent scroll wrapper owns overflow. */
export const tableGridTableClasses = tableGridTableBaseClasses

/** Embedded preview tables stretch to the preview pane width. */
export const tableGridEmbeddedTableClasses = tableGridTableBaseClasses

export const tableGridHeaderCellClasses = UI_TABLE_COMPACT_HEAD_BAND_CLASS

export const tableGridRowHeaderCellClasses = UI_TABLE_COMPACT_STICKY_CELL_CLASS

export const tableGridRowHeaderHeaderClasses = UI_TABLE_COMPACT_STICKY_HEAD_CLASS

export const tableGridValueCellClasses = UI_TABLE_COMPACT_CELL_CLASS

export const tableGridEmptyBodyCellClasses = 'py-6 text-center text-style-supporting'

export const tableGridReadOnlyFrameClasses = UI_TABLE_COMPACT_READ_ONLY_FRAME_CLASS
