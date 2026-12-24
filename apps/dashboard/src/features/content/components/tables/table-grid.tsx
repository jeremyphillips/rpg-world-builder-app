import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@rpg/ui'

import {
  isTableGridDataRow,
  isTableGridTierSeparatorRow,
  type TableGridPresentation,
} from '../../lib/tables/table-grid-presentation'
import { ProgressionTierSeparatorTableRow } from './progression-tier-separator'
import {
  tableGridEmptyBodyCellClasses,
  tableGridEmbeddedTableClasses,
  tableGridTableClasses,
} from './table-grid.variants'

const MISSING_VALUE = '—'

export type TableGridProps = {
  presentation: TableGridPresentation
  caption?: string
  /**
   * When set, renders a leading row-header column labeled with this string.
   * Progression tables pass `"Level"`; general tables omit this prop entirely.
   */
  rowHeaderLabel?: string
  /** Centered body placeholder when the presentation has columns but no rows. */
  emptyBodyMessage?: string
  /**
   * `embedded` renders a bare `<table>` so a parent owns horizontal scroll (table
   * builder preview). Default `table-shell` keeps the `@rpg/ui` Table scroll wrapper.
   */
  scrollMode?: 'table-shell' | 'embedded'
}

export function TableGrid({
  presentation,
  caption,
  rowHeaderLabel,
  emptyBodyMessage,
  scrollMode = 'table-shell',
}: TableGridProps) {
  const heading = caption ?? presentation.name
  const showRowHeader = rowHeaderLabel !== undefined
  const columnCount = presentation.columns.length + (showRowHeader ? 1 : 0)

  const tableBody = (
    <>
      {heading ? <caption className="sr-only">{heading}</caption> : null}
      <TableHeader>
        <TableRow className="ui-data-table__header-row">
          {showRowHeader ? (
            <TableHead scope="col" paint="none" className="ui-table-compact__sticky-head">
              {rowHeaderLabel}
            </TableHead>
          ) : null}
          {presentation.columns.map((column) => (
            <TableHead
              key={column.key}
              scope="col"
              paint="none"
              className="ui-table-compact__head-band"
            >
              {column.label ?? column.key}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {presentation.rows.length === 0 && emptyBodyMessage ? (
          <TableRow>
            <TableCell colSpan={columnCount} paint="none" className={tableGridEmptyBodyCellClasses}>
              {emptyBodyMessage}
            </TableCell>
          </TableRow>
        ) : (
          presentation.rows.map((row, index) => {
            if (isTableGridTierSeparatorRow(row)) {
              return (
                <ProgressionTierSeparatorTableRow
                  key={`tier-separator-${index}`}
                  colSpan={columnCount}
                  label={row.label}
                  variant="preview"
                />
              )
            }

            if (!isTableGridDataRow(row)) return null

            return (
              <TableRow key={row.rowHeader ?? `row-${index}`}>
                {showRowHeader ? (
                  <TableHead scope="row" paint="none" className="ui-table-compact__sticky-cell">
                    {row.rowHeader ?? MISSING_VALUE}
                  </TableHead>
                ) : null}
                {presentation.columns.map((column) => (
                  <TableCell key={column.key} paint="none" className="ui-table-compact__cell">
                    {row.cells[column.key] ?? MISSING_VALUE}
                  </TableCell>
                ))}
              </TableRow>
            )
          })
        )}
      </TableBody>
    </>
  )

  if (scrollMode === 'embedded') {
    return <table className={tableGridEmbeddedTableClasses}>{tableBody}</table>
  }

  return (
    <Table wrapClassName="ui-table-compact__frame" className={tableGridTableClasses}>
      {tableBody}
    </Table>
  )
}
