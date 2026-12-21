import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import {
  UI_TABLE_COMPACT_READ_ONLY_FRAME_CLASS,
  UI_TABLE_COMPACT_READ_ONLY_HOST_CLASS,
} from '@rpg/ui'

import type { TableGridPresentation } from '../../lib/tables/table-grid-presentation'
import { TableGrid } from './table-grid'

const samplePresentation: TableGridPresentation = {
  columns: [
    { key: 'uses', label: 'Uses' },
    { key: 'damage', label: 'Damage' },
  ],
  rows: [
    { rowHeader: 1, cells: { uses: '2', damage: '+2' } },
    { rowHeader: 9, cells: { uses: '4', damage: '+3' } },
  ],
}

describe('TableGrid', () => {
  it('renders no leading row-header column when rowHeaderLabel is omitted', () => {
    render(<TableGrid presentation={samplePresentation} />)

    expect(screen.queryByRole('columnheader', { name: 'Level' })).not.toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Uses' })).toBeInTheDocument()
    expect(screen.getAllByRole('columnheader')).toHaveLength(2)
  })

  it('does not render a leading row-header column when rowHeaderLabel is explicitly undefined', () => {
    render(<TableGrid presentation={samplePresentation} rowHeaderLabel={undefined} />)

    expect(screen.queryByRole('columnheader', { name: 'Level' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('columnheader')).toHaveLength(2)
  })

  it('renders a leading row-header column when rowHeaderLabel is set', () => {
    render(<TableGrid presentation={samplePresentation} rowHeaderLabel="Level" />)

    const levelHeader = screen.getByRole('columnheader', { name: 'Level' })
    expect(levelHeader).toBeInTheDocument()
    expect(levelHeader.className).toMatch(/sticky/)
    expect(screen.getByRole('rowheader', { name: '1' })).toBeInTheDocument()
    expect(screen.getByRole('rowheader', { name: '9' })).toBeInTheDocument()
    expect(screen.getAllByRole('columnheader')).toHaveLength(3)
  })

  it('paints progression headers and cells with ui-table-compact only', () => {
    render(<TableGrid presentation={samplePresentation} rowHeaderLabel="Level" />)

    const levelHeader = screen.getByRole('columnheader', { name: 'Level' })
    expect(levelHeader).toHaveClass('ui-table-compact__sticky-head')
    expect(levelHeader).not.toHaveClass('ui-table__head')

    expect(screen.getByRole('columnheader', { name: 'Uses' })).toHaveClass(
      'ui-table-compact__head-band',
    )
    expect(screen.getByRole('columnheader', { name: 'Uses' })).not.toHaveClass('ui-table__head')

    const rowHeader = screen.getByRole('rowheader', { name: '1' })
    expect(rowHeader).toHaveClass('ui-table-compact__sticky-cell')
    expect(rowHeader).not.toHaveClass('ui-table__head', 'ui-table__cell')

    const valueCell = screen.getByRole('cell', { name: '2' })
    expect(valueCell).toHaveClass('ui-table-compact__cell')
    expect(valueCell).not.toHaveClass('ui-table__cell')

    const dataRows = screen
      .getAllByRole('row')
      .filter((row) => row.querySelector('th[scope="row"]'))
    for (const row of dataRows) {
      expect(row).not.toHaveClass('ui-table__row')
    }
  })

  it('applies shared read-only frame on table-shell and read-only host on embedded', () => {
    const { container: shell } = render(
      <TableGrid presentation={samplePresentation} rowHeaderLabel="Level" />,
    )
    const shellWrap = shell.querySelector('.ui-table-wrap')
    expect(shellWrap).toHaveClass(UI_TABLE_COMPACT_READ_ONLY_FRAME_CLASS)
    expect(shell.querySelector('table')).toHaveClass(UI_TABLE_COMPACT_READ_ONLY_HOST_CLASS)
    expect(shell.querySelectorAll(`.${UI_TABLE_COMPACT_READ_ONLY_FRAME_CLASS}`)).toHaveLength(1)

    const { container: embedded } = render(
      <TableGrid presentation={samplePresentation} rowHeaderLabel="Level" scrollMode="embedded" />,
    )
    expect(embedded.querySelector('table')).toHaveClass(UI_TABLE_COMPACT_READ_ONLY_HOST_CLASS)
    expect(embedded.querySelector('.ui-table-wrap')).toBeNull()
    expect(embedded.querySelector(`.${UI_TABLE_COMPACT_READ_ONLY_FRAME_CLASS}`)).toBeNull()
  })

  it('renders shell and embedded tables at full width', () => {
    const { container: shell } = render(
      <TableGrid presentation={samplePresentation} rowHeaderLabel="Level" />,
    )
    expect(shell.querySelector('table')?.className).toMatch(/w-full/)

    const { container: embedded } = render(
      <TableGrid presentation={samplePresentation} rowHeaderLabel="Level" scrollMode="embedded" />,
    )
    const table = embedded.querySelector('table')
    expect(table).toBeTruthy()
    expect(table?.className).toMatch(/w-full/)
    expect(embedded.querySelector('[class*="overflow-auto"] table')).toBeNull()
  })

  it('renders a centered empty-body message when rows are absent', () => {
    render(
      <TableGrid
        presentation={{
          columns: [{ key: 'effect', label: 'Column 1' }],
          rows: [],
        }}
        rowHeaderLabel="Level"
        emptyBodyMessage="No rows yet."
      />,
    )

    expect(screen.getByRole('columnheader', { name: 'Level' })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Column 1' })).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: 'No rows yet.' })).toBeInTheDocument()
  })

  it('renders tier separator rows in progression previews', () => {
    render(
      <TableGrid
        presentation={{
          columns: [{ key: 'xp', label: 'XP required' }],
          rows: [
            { rowHeader: 20, cells: { xp: '355,000' } },
            { kind: 'tierSeparator', label: 'Epic Destiny Tier' },
            { rowHeader: 21, cells: { xp: '405,000' } },
          ],
        }}
        rowHeaderLabel="Level"
      />,
    )

    expect(screen.getByText('Epic Destiny Tier')).toBeInTheDocument()
  })

  it('renders em dashes for missing cell values', () => {
    render(
      <TableGrid
        presentation={{
          columns: [{ key: 'uses', label: 'Uses' }],
          rows: [{ rowHeader: 1, cells: {} }],
        }}
        rowHeaderLabel="Level"
      />,
    )

    expect(screen.getAllByRole('cell', { name: '—' })).toHaveLength(1)
  })
})
