export type TableCompactClassSpec = {
  key: string
  className: string
  useCase: string
}

export const TABLE_COMPACT_CLASS_SPECS: readonly TableCompactClassSpec[] = [
  {
    key: 'sticky-head',
    className: 'ui-table-compact__sticky-head',
    useCase: 'Sticky corner header (70px) on progression `<table>` grids',
  },
  {
    key: 'sticky-cell',
    className: 'ui-table-compact__sticky-cell',
    useCase: 'Sticky row label (70px); row-hover via `.group` ancestor',
  },
  {
    key: 'sticky-pin',
    className: 'ui-table-compact__sticky-pin',
    useCase: 'Sticky level column chrome only (table-builder CSS grid)',
  },
  {
    key: 'sticky-pin-head',
    className: 'ui-table-compact__sticky-pin-head',
    useCase: 'Sticky level header in table-builder values grid',
  },
  {
    key: 'col-head',
    className: 'ui-table-compact__col-head',
    useCase: 'Non-sticky compact column header cell',
  },
  {
    key: 'col',
    className: 'ui-table-compact__col',
    useCase: 'Fixed 70px width column track (non-sticky)',
  },
  {
    key: 'col-head-inner',
    className: 'ui-table-compact__col-head-inner',
    useCase: 'Inner stack for column title + control inside a compact header cell',
  },
  {
    key: 'cell',
    className: 'ui-table-compact__cell',
    useCase: 'Compact body data cell',
  },
  {
    key: 'head-band',
    className: 'ui-table-compact__head-band',
    useCase: 'Centered medium-weight column title (with data-table header row band)',
  },
  {
    key: 'read-only-frame',
    className: 'ui-table-compact__frame',
    useCase: 'Outer border, radius, and horizontal overflow for read-only progression tables',
  },
  {
    key: 'read-only-host',
    className: 'ui-table-compact--read-only',
    useCase: '`<table>` host — body row dividers without `paint="default"` on compact rows',
  },
]
