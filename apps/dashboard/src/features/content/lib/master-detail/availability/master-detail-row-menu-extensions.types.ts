import type { DetailOverflowActionGroup } from '../../detail/detail-overflow-actions'

/** Closed semantic overflow extensions allowed on master-detail editor shells. */
export type MasterDetailRowMenuExtensions = {
  /** Monster action section moves — the only registered cross-row extension. */
  moveGroup?: DetailOverflowActionGroup
}

export const MASTER_DETAIL_ROW_MENU_EXTENSIONS_NONE = {} satisfies MasterDetailRowMenuExtensions
