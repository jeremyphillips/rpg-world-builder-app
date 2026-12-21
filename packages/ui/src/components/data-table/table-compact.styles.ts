export const UI_TABLE_COMPACT_STICKY_HEAD_CLASS = 'ui-table-compact__sticky-head' as const

export const UI_TABLE_COMPACT_STICKY_CELL_CLASS = 'ui-table-compact__sticky-cell' as const

export const UI_TABLE_COMPACT_STICKY_PIN_CLASS = 'ui-table-compact__sticky-pin' as const

export const UI_TABLE_COMPACT_STICKY_PIN_HEAD_CLASS = 'ui-table-compact__sticky-pin-head' as const

export const UI_TABLE_COMPACT_COL_HEAD_CLASS = 'ui-table-compact__col-head' as const

export const UI_TABLE_COMPACT_COL_CLASS = 'ui-table-compact__col' as const

export const UI_TABLE_COMPACT_CELL_CLASS = 'ui-table-compact__cell' as const

export const UI_TABLE_COMPACT_HEAD_BAND_CLASS = 'ui-table-compact__head-band' as const

export const UI_TABLE_COMPACT_COL_HEAD_INNER_CLASS = 'ui-table-compact__col-head-inner' as const

/** Bordered, rounded scroll host for read-only compact progression tables. */
export const UI_TABLE_COMPACT_READ_ONLY_FRAME_CLASS = 'ui-table-compact__frame' as const

/** Table host modifier — enables compact-owned body row dividers (no `ui-table__row`). */
export const UI_TABLE_COMPACT_READ_ONLY_HOST_CLASS = 'ui-table-compact--read-only' as const

export type TableCompactClassSpec = {
  key: string
  className: string
  useCase: string
}

export const TABLE_COMPACT_CLASS_SPECS: readonly TableCompactClassSpec[] = [
  {
    key: 'sticky-head',
    className: UI_TABLE_COMPACT_STICKY_HEAD_CLASS,
    useCase: 'Sticky corner header (70px) on progression `<table>` grids',
  },
  {
    key: 'sticky-cell',
    className: UI_TABLE_COMPACT_STICKY_CELL_CLASS,
    useCase: 'Sticky row label (70px); row-hover via `.group` ancestor',
  },
  {
    key: 'sticky-pin',
    className: UI_TABLE_COMPACT_STICKY_PIN_CLASS,
    useCase: 'Sticky level column chrome only (table-builder CSS grid)',
  },
  {
    key: 'sticky-pin-head',
    className: UI_TABLE_COMPACT_STICKY_PIN_HEAD_CLASS,
    useCase: 'Sticky level header in table-builder values grid',
  },
  {
    key: 'col-head',
    className: UI_TABLE_COMPACT_COL_HEAD_CLASS,
    useCase: 'Non-sticky compact column header cell',
  },
  {
    key: 'col',
    className: UI_TABLE_COMPACT_COL_CLASS,
    useCase: 'Fixed 70px width column track (non-sticky)',
  },
  {
    key: 'col-head-inner',
    className: UI_TABLE_COMPACT_COL_HEAD_INNER_CLASS,
    useCase: 'Inner stack for column title + control inside a compact header cell',
  },
  {
    key: 'cell',
    className: UI_TABLE_COMPACT_CELL_CLASS,
    useCase: 'Compact body data cell',
  },
  {
    key: 'head-band',
    className: UI_TABLE_COMPACT_HEAD_BAND_CLASS,
    useCase: 'Centered medium-weight column title (with data-table header row band)',
  },
  {
    key: 'read-only-frame',
    className: UI_TABLE_COMPACT_READ_ONLY_FRAME_CLASS,
    useCase: 'Outer border, radius, and horizontal overflow for read-only progression tables',
  },
  {
    key: 'read-only-host',
    className: UI_TABLE_COMPACT_READ_ONLY_HOST_CLASS,
    useCase: '`<table>` host — body row dividers without `paint="default"` on compact rows',
  },
]
