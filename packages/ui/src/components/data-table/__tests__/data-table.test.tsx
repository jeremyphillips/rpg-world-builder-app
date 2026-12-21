import { describe, expect, it, vi } from 'vitest'
import * as React from 'react'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expectNoAxeViolations, itAxe } from '@rpg/ui/test-utils'
import type { Column, ColumnDef } from '@tanstack/react-table'

import {
  BooleanCell,
  DataTable,
  NameCell,
  RowActionsMenu,
  SortableHeader,
  TableBadgeCell,
} from '../data-table.client'

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

interface Item {
  id: string
  name: string
  category: string
  active: boolean
}

const DATA: Item[] = [
  { id: '1', name: 'Alpha', category: 'warrior', active: true },
  { id: '2', name: 'Beta', category: 'caster', active: false },
  { id: '3', name: 'Gamma', category: 'warrior', active: true },
  { id: '4', name: 'Delta', category: 'caster', active: false },
  { id: '5', name: 'Epsilon', category: 'rogue', active: true },
]

const COLUMNS: ColumnDef<Item>[] = [
  {
    accessorKey: 'name',
    header: ({ column }) => <SortableHeader column={column}>Name</SortableHeader>,
  },
  {
    accessorKey: 'category',
    header: 'Category',
  },
  {
    accessorKey: 'active',
    header: 'Active',
    cell: ({ row }) => <BooleanCell value={row.getValue('active')} />,
  },
]

function renderTable(overrides: Partial<Parameters<typeof DataTable<Item>>[0]> = {}) {
  return render(<DataTable columns={COLUMNS} data={DATA} defaultPageSize={10} {...overrides} />)
}

// ---------------------------------------------------------------------------
// Basic rendering
// ---------------------------------------------------------------------------

describe('DataTable — rendering', () => {
  it('renders all rows by default', () => {
    renderTable()
    // +1 for the header row
    expect(screen.getAllByRole('row')).toHaveLength(DATA.length + 1)
  })

  it('renders column headers via columnheader role', () => {
    renderTable()
    // <th> inside <thead> has role="columnheader"
    expect(screen.getByRole('columnheader', { name: 'Category' })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Active' })).toBeInTheDocument()
  })

  it('renders the sortable Name column header', () => {
    renderTable()
    // SortableHeader renders a button inside the <th>
    expect(screen.getByRole('button', { name: /sort by name/i })).toBeInTheDocument()
  })

  it('renders empty-state row when data is empty', () => {
    renderTable({ data: [] })
    expect(screen.getByText('No results.')).toBeInTheDocument()
    const emptyCell = screen.getByText('No results.').closest('td')
    expect(emptyCell).toHaveClass('ui-data-table__empty')
    expect(emptyCell?.closest('tr')).toHaveClass('ui-data-table__empty-row')
    expect(emptyCell?.closest('tr')).not.toHaveClass('ui-data-table__row')
  })

  it('renders caption when provided', () => {
    renderTable({ caption: 'All items' })
    const caption = screen.getByText('All items')
    expect(caption).toBeInTheDocument()
    expect(caption).toHaveClass('text-fine-md', 'italic', 'text-muted-foreground')
  })

  it('renders the Columns button', () => {
    renderTable()
    expect(screen.getByRole('button', { name: /columns/i })).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// Shared cell helpers
// ---------------------------------------------------------------------------

describe('DataTable cell helpers', () => {
  it('NameCell renders semibold text', () => {
    render(<NameCell>Barbarian</NameCell>)
    expect(screen.getByText('Barbarian')).toHaveClass('font-data-name')
  })

  it('TableBadgeCell renders a compact badge', () => {
    render(
      <TableBadgeCell appearance="soft" tone="neutral">
        System
      </TableBadgeCell>,
    )
    expect(screen.getByText('System')).toBeInTheDocument()
  })
})

describe('SortableHeader', () => {
  function createSortableColumnMock(): Column<Item, unknown> {
    return {
      getIsSorted: () => false as const,
      toggleSorting: vi.fn(),
    } as unknown as Column<Item, unknown>
  }

  it('renders label, sort icon, and info inline', () => {
    render(
      <SortableHeader
        column={createSortableColumnMock()}
        label="My characters"
        info="Character-scoped usage only."
      >
        My characters
      </SortableHeader>,
    )

    expect(screen.getByRole('button', { name: 'Sort by My characters' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'About My characters' })).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Change sort direction for My characters' }),
    ).not.toBeInTheDocument()
  })

  it('sorts when the sort control is clicked', async () => {
    const user = userEvent.setup()
    const toggleSorting = vi.fn()
    const column = {
      getIsSorted: () => false as const,
      toggleSorting,
    } as unknown as Column<Item, unknown>

    render(
      <SortableHeader column={column} label="My characters" info="Character-scoped usage only.">
        My characters
      </SortableHeader>,
    )

    await user.click(screen.getByRole('button', { name: 'Sort by My characters' }))
    expect(toggleSorting).toHaveBeenCalledTimes(1)
  })

  itAxe('has no axe accessibility violations with info', async () => {
    const { container } = render(
      <SortableHeader
        column={createSortableColumnMock()}
        label="My characters"
        info="Character-scoped usage only."
      >
        My characters
      </SortableHeader>,
    )
    await expectNoAxeViolations(container)
  })
})

// ---------------------------------------------------------------------------
// Column sorting
// ---------------------------------------------------------------------------

describe('DataTable — sorting', () => {
  it('marks sortable headers with aria-sort="none" before sorting', () => {
    renderTable()
    const nameHeader = screen.getByRole('columnheader', { name: 'Name' })
    expect(nameHeader).toHaveAttribute('aria-sort', 'none')
  })

  it('updates aria-sort after clicking a sortable header', async () => {
    const user = userEvent.setup()
    renderTable()

    const nameHeader = screen.getByRole('columnheader', { name: 'Name' })
    await user.click(screen.getByRole('button', { name: /sort by name/i }))

    expect(nameHeader).toHaveAttribute('aria-sort', 'ascending')
  })

  it('shows a directional chevron on the actively sorted column', async () => {
    const user = userEvent.setup()
    const { container } = renderTable()

    const sortButton = screen.getByRole('button', { name: /sort by name/i })
    expect(sortButton.querySelector('[data-icon="chevron-up"]')).not.toBeInTheDocument()

    await user.click(sortButton)

    expect(sortButton.querySelector('[data-icon="chevron-up"]')).toBeInTheDocument()
    expect(container.querySelector('[data-icon="arrow-up-down"]')).not.toBeInTheDocument()
  })

  it('applies column tone classes to body cells', () => {
    const tonedColumns: ColumnDef<Item>[] = [
      {
        accessorKey: 'name',
        header: 'Name',
        meta: { columnTone: 'identity' },
      },
      {
        accessorKey: 'category',
        header: 'Category',
        meta: { columnTone: 'data' },
      },
      {
        accessorKey: 'active',
        header: 'Active',
        cell: ({ row }) => <BooleanCell value={row.getValue('active')} />,
        meta: { columnTone: 'neutral' },
      },
    ]

    renderTable({ columns: tonedColumns })

    const rows = screen.getAllByRole('row').slice(1)
    const firstRowCells = within(rows[0]!).getAllByRole('cell')

    expect(firstRowCells[0]).not.toHaveClass('bg-control-selected')
    expect(firstRowCells[0]).not.toHaveClass('text-muted-foreground')
    expect(firstRowCells[1]).toHaveClass('ui-data-table__cell--muted')
    expect(firstRowCells[1]).not.toHaveClass('bg-surface-muted')
    expect(firstRowCells[2]).not.toHaveClass('bg-surface-muted')
    expect(firstRowCells[2]).not.toHaveClass('bg-control-selected')
  })
})

// ---------------------------------------------------------------------------
// Row selection
// ---------------------------------------------------------------------------

describe('DataTable — row selection', () => {
  it('does not render selection checkboxes by default', () => {
    renderTable()
    expect(screen.queryByRole('checkbox', { name: 'Select row' })).not.toBeInTheDocument()
  })

  it('renders a select-all checkbox in the header when enableRowSelection is true', () => {
    renderTable({ enableRowSelection: true })
    const [headerRow] = screen.getAllByRole('row')
    expect(
      within(headerRow!).getByRole('checkbox', { name: 'Select all rows on this page' }),
    ).toBeInTheDocument()
  })

  it('applies 12px right padding to the select column header and body cells', () => {
    renderTable({ enableRowSelection: true })
    const [headerRow, firstDataRow] = screen.getAllByRole('row')
    const headerCheckbox = within(headerRow!).getByRole('checkbox', {
      name: 'Select all rows on this page',
    })
    const rowCheckbox = within(firstDataRow!).getByRole('checkbox', { name: 'Select row' })

    expect(headerCheckbox.closest('th')).toHaveClass('ui-data-table__select')
    expect(rowCheckbox.closest('td')).toHaveClass('ui-data-table__select')
  })

  it('renders per-row checkboxes when enableRowSelection is true', () => {
    renderTable({ enableRowSelection: true })
    expect(screen.getAllByRole('checkbox', { name: 'Select row' })).toHaveLength(DATA.length)
  })

  it('calls onRowSelectionChange with the selected rows', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    renderTable({ enableRowSelection: true, onRowSelectionChange: onSelect })

    const [, firstDataRow] = screen.getAllByRole('row') // index 0 is header
    const firstRowCheckbox = within(firstDataRow!).getByRole('checkbox', { name: 'Select row' })
    await user.click(firstRowCheckbox)

    expect(onSelect).toHaveBeenLastCalledWith(
      expect.arrayContaining([expect.objectContaining({ name: 'Alpha' })]),
    )
  })

  it('selects all rows via the header checkbox', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    renderTable({ enableRowSelection: true, onRowSelectionChange: onSelect })

    const headerCheckbox = screen.getByRole('checkbox', { name: 'Select all rows on this page' })
    await user.click(headerCheckbox)

    expect(onSelect).toHaveBeenLastCalledWith(
      expect.arrayContaining(DATA.map((d) => expect.objectContaining({ id: d.id }))),
    )
  })

  it('marks the row tr with data-state=selected when selected', async () => {
    const user = userEvent.setup()
    renderTable({ enableRowSelection: true })

    const [, firstDataRow] = screen.getAllByRole('row')
    await user.click(within(firstDataRow!).getByRole('checkbox', { name: 'Select row' }))

    expect(firstDataRow).toHaveAttribute('data-state', 'selected')
  })

  it('uses contextual selectRow labels when provided', () => {
    renderTable({
      enableRowSelection: true,
      selectionLabels: {
        selectAll: (count) => `Select all ${count} rows on this page`,
        selectRow: (row) => `Select ${row.name}`,
      },
    })

    expect(
      screen.getByRole('checkbox', { name: 'Select all 5 rows on this page' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Select Alpha' })).toBeInTheDocument()
  })

  it('renders the selection column with a persisted user column order', () => {
    renderTable({
      enableRowSelection: true,
      initialColumnOrder: ['name', 'category', 'active'],
    })

    expect(screen.getAllByRole('checkbox', { name: 'Select row' })).toHaveLength(DATA.length)
    const [headerRow] = screen.getAllByRole('row')
    expect(within(headerRow!).getAllByRole('columnheader')[0]).toHaveTextContent('')
  })

  it('supports controlled row selection state', async () => {
    const user = userEvent.setup()
    const onStateChange = vi.fn()

    function ControlledTable() {
      const [rowSelection, setRowSelection] = React.useState<Record<string, boolean>>({})
      return (
        <DataTable
          columns={COLUMNS}
          data={DATA}
          defaultPageSize={10}
          enableRowSelection
          rowSelection={rowSelection}
          onRowSelectionStateChange={(next) => {
            onStateChange(next)
            setRowSelection(next)
          }}
        />
      )
    }

    render(<ControlledTable />)

    const [, firstDataRow] = screen.getAllByRole('row')
    await user.click(within(firstDataRow!).getByRole('checkbox', { name: 'Select row' }))

    expect(onStateChange).toHaveBeenCalled()
    expect(firstDataRow).toHaveAttribute('data-state', 'selected')
  })
})

// ---------------------------------------------------------------------------
// Utility strip
// ---------------------------------------------------------------------------

describe('DataTable — utilityStrip', () => {
  it('renders the default Columns toolbar when utilityStrip is omitted', () => {
    renderTable()
    expect(screen.getByRole('button', { name: /columns/i })).toBeInTheDocument()
  })

  it('replaces the default toolbar when utilityStrip is provided', () => {
    renderTable({
      utilityStrip: (controls) => {
        const { ColumnVisibilityTrigger } = controls
        return (
          <div>
            <span>Custom strip</span>
            <ColumnVisibilityTrigger aria-label="Choose visible columns" />
          </div>
        )
      },
    })

    expect(screen.getByText('Custom strip')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Choose visible columns' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Columns$/ })).not.toBeInTheDocument()
  })

  it('exposes page selection helpers on utility controls', async () => {
    const user = userEvent.setup()

    renderTable({
      enableRowSelection: true,
      utilityStrip: (controls) => (
        <button type="button" onClick={() => controls.toggleAllPageRowsSelected(true)}>
          Select all page ({controls.pageRowCount})
        </button>
      ),
    })

    await user.click(screen.getByRole('button', { name: 'Select all page (5)' }))

    const headerCheckbox = screen.getByRole('checkbox', { name: 'Select all rows on this page' })
    expect(headerCheckbox).toBeChecked()
  })

  it('nests the utility strip inside the table card shell', () => {
    renderTable({
      utilityStrip: () => <span>Custom strip</span>,
    })

    const strip = screen.getByText('Custom strip')
    const table = screen.getByRole('table')
    const cardShell = strip.closest('.ui-data-table__table-wrap')

    expect(cardShell).toBeInTheDocument()
    expect(cardShell).toContainElement(strip)
    expect(cardShell).toContainElement(table)

    const stripParent = strip.parentElement
    expect(stripParent).toHaveClass('w-full')
    expect(stripParent?.nextElementSibling).toContainElement(table)
  })
})

// ---------------------------------------------------------------------------
// Row actions
// ---------------------------------------------------------------------------

describe('DataTable — row actions', () => {
  it('renders an actions cell in each row when rowActions is provided', () => {
    renderTable({
      rowActions: (row) => <button type="button">Edit {row.name}</button>,
    })
    expect(screen.getAllByRole('button', { name: /^Edit / })).toHaveLength(DATA.length)
  })

  it('does not notify onColumnChange on mount', () => {
    const onChange = vi.fn()
    render(<DataTable columns={COLUMNS} data={DATA} onColumnChange={onChange} />)

    expect(onChange).not.toHaveBeenCalled()
  })

  it('does not notify onColumnChange again when the parent rerenders', () => {
    const onChange = vi.fn()
    const rowActions = (row: Item) => <button type="button">Edit {row.name}</button>

    const { rerender } = render(
      <DataTable columns={COLUMNS} data={DATA} onColumnChange={onChange} rowActions={rowActions} />,
    )

    const callsAfterMount = onChange.mock.calls.length

    for (let index = 0; index < 5; index += 1) {
      rerender(
        <DataTable
          columns={COLUMNS}
          data={DATA}
          onColumnChange={onChange}
          rowActions={rowActions}
        />,
      )
    }

    expect(onChange.mock.calls.length).toBe(callsAfterMount)
  })

  it('does not notify onColumnChange again when rowActions is reallocated each render', () => {
    const onChange = vi.fn()

    const { rerender } = render(
      <DataTable
        columns={COLUMNS}
        data={DATA}
        onColumnChange={onChange}
        rowActions={(row) => <button type="button">Edit {row.name}</button>}
      />,
    )

    const callsAfterMount = onChange.mock.calls.length

    for (let index = 0; index < 5; index += 1) {
      rerender(
        <DataTable
          columns={COLUMNS}
          data={DATA}
          onColumnChange={onChange}
          rowActions={(row) => <button type="button">Edit {row.name}</button>}
        />,
      )
    }

    expect(onChange.mock.calls.length).toBe(callsAfterMount)
  })
})

// ---------------------------------------------------------------------------
// Pagination
// ---------------------------------------------------------------------------

describe('DataTable — pagination', () => {
  it('shows the correct row count label', () => {
    renderTable()
    expect(screen.getByText(`1–${DATA.length} of ${DATA.length}`)).toBeInTheDocument()
  })

  it('disables Previous on the first page', () => {
    renderTable()
    expect(screen.getByRole('button', { name: 'Go to previous page' })).toBeDisabled()
  })

  it('disables Next when all rows fit on one page', () => {
    renderTable()
    expect(screen.getByRole('button', { name: 'Go to next page' })).toBeDisabled()
  })

  it('enables Next when there are more rows than the page size', () => {
    renderTable({ defaultPageSize: 2 })
    expect(screen.getByRole('button', { name: 'Go to next page' })).not.toBeDisabled()
  })

  it('navigates to the next page', async () => {
    const user = userEvent.setup()
    renderTable({ defaultPageSize: 2 })

    await user.click(screen.getByRole('button', { name: 'Go to next page' }))
    expect(screen.getByText(/3–4 of 5/)).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// BooleanCell
// ---------------------------------------------------------------------------

describe('BooleanCell', () => {
  it('renders a Check icon with aria-label "Yes" when value is true', () => {
    render(<BooleanCell value={true} />)
    expect(screen.getByLabelText('Yes')).toBeInTheDocument()
  })

  it('renders an X icon with aria-label "No" when value is false', () => {
    render(<BooleanCell value={false} />)
    expect(screen.getByLabelText('No')).toBeInTheDocument()
  })

  it('renders text "Yes" when icons is false and value is true', () => {
    render(<BooleanCell value={true} icons={false} />)
    expect(screen.getByText('Yes')).toBeInTheDocument()
  })

  it('renders text "—" when icons is false and value is false', () => {
    render(<BooleanCell value={false} icons={false} />)
    expect(screen.getByText('—')).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// Column panel
// ---------------------------------------------------------------------------

describe('DataTable — column panel', () => {
  it('renders a Columns button', () => {
    renderTable()
    expect(screen.getByRole('button', { name: /columns/i })).toBeInTheDocument()
  })

  it('opens the column panel and shows a search input', async () => {
    const user = userEvent.setup()
    renderTable()
    await user.click(screen.getByRole('button', { name: /columns/i }))
    expect(screen.getByRole('searchbox', { name: /search columns/i })).toBeInTheDocument()
  })

  it('shows a Reset columns button in the column panel', async () => {
    const user = userEvent.setup()
    renderTable()
    await user.click(screen.getByRole('button', { name: /columns/i }))
    expect(screen.getByRole('button', { name: /reset columns/i })).toBeInTheDocument()
  })

  it('calls onColumnChange when a column is hidden', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    renderTable({ onColumnChange: onChange })

    await user.click(screen.getByRole('button', { name: /columns/i }))
    await user.click(screen.getByRole('checkbox', { name: /category/i }))

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        visibility: expect.objectContaining({ category: false }),
      }),
    )
  })
})

// ---------------------------------------------------------------------------
// RowActionsMenu
// ---------------------------------------------------------------------------

describe('RowActionsMenu', () => {
  it('renders an ellipsis trigger button', () => {
    render(
      <RowActionsMenu
        triggerLabel="Open actions for Fire Bolt"
        items={[{ kind: 'action', id: 'edit', label: 'Edit', onSelect: vi.fn() }]}
      />,
    )
    expect(screen.getByRole('button', { name: 'Open actions for Fire Bolt' })).toBeInTheDocument()
  })

  it('uses an owner-sized glyph on compact icon-xs triggers', () => {
    const { container } = render(
      <RowActionsMenu
        triggerSize="compact"
        triggerLabel="Open actions"
        items={[{ kind: 'action', id: 'edit', label: 'Edit', onSelect: vi.fn() }]}
      />,
    )

    const trigger = screen.getByRole('button', { name: 'Open actions' })
    expect(trigger).toHaveClass('ui-button--icon-xs')
    const glyph = container.querySelector('svg')
    expect(glyph).toHaveClass('ui-icon', 'ui-icon--owner')
    expect(glyph).not.toHaveClass('ui-icon--md')
  })

  it('keeps an md glyph on default triggers', () => {
    const { container } = render(
      <RowActionsMenu
        triggerLabel="Open actions"
        items={[{ kind: 'action', id: 'edit', label: 'Edit', onSelect: vi.fn() }]}
      />,
    )

    const trigger = screen.getByRole('button', { name: 'Open actions' })
    expect(trigger).toHaveClass('ui-button--icon-sm')
    const glyph = container.querySelector('svg')
    expect(glyph).toHaveClass('ui-icon', 'ui-icon--md')
    expect(glyph).not.toHaveClass('ui-icon--owner')
  })

  it('renders link and action items', async () => {
    const user = userEvent.setup()
    const onDelete = vi.fn()

    render(
      <RowActionsMenu
        triggerLabel="Open actions"
        items={[
          { kind: 'link', id: 'edit', label: 'Edit', href: '/edit/1' },
          {
            kind: 'action',
            id: 'delete',
            label: 'Delete',
            destructive: true,
            separatorBefore: true,
            onSelect: onDelete,
          },
        ]}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Open actions' }))

    expect(screen.getByRole('menuitem', { name: 'Edit' })).toHaveAttribute('href', '/edit/1')
    await user.click(screen.getByRole('menuitem', { name: 'Delete' }))
    expect(onDelete).toHaveBeenCalledTimes(1)
  })

  it('renders disabled action explanations with an info tooltip trigger', async () => {
    const user = userEvent.setup()

    render(
      <RowActionsMenu
        triggerLabel="Open actions"
        items={[
          {
            kind: 'action',
            id: 'delete',
            label: 'Delete',
            disabled: true,
            disabledReason: 'Only owners can delete',
            onSelect: vi.fn(),
          },
        ]}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Open actions' }))

    expect(screen.getByRole('menuitem', { name: /delete/i })).toHaveAttribute('data-disabled')
    expect(screen.getByRole('button', { name: 'Why Delete is unavailable' })).toBeInTheDocument()
  })

  it('disables the trigger while pending', () => {
    render(
      <RowActionsMenu
        triggerLabel="Open actions"
        disabled
        items={[{ kind: 'action', id: 'edit', label: 'Edit', onSelect: vi.fn() }]}
      />,
    )

    expect(screen.getByRole('button', { name: 'Open actions' })).toBeDisabled()
  })

  it('renders a custom LinkComponent for link items', async () => {
    const user = userEvent.setup()

    render(
      <RowActionsMenu
        triggerLabel="Open actions"
        LinkComponent={({ href, children }) => (
          <a href={href} data-testid="router-edit-link">
            {children}
          </a>
        )}
        items={[{ kind: 'link', id: 'edit', label: 'Edit', href: '/edit/1' }]}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Open actions' }))

    expect(screen.getByTestId('router-edit-link')).toHaveAttribute('href', '/edit/1')
  })

  it('renders an optional footer section', async () => {
    const user = userEvent.setup()

    render(
      <RowActionsMenu triggerLabel="Open actions" items={[]} footer={<div>Campaign footer</div>} />,
    )

    await user.click(screen.getByRole('button', { name: 'Open actions' }))

    expect(screen.getByText('Campaign footer')).toBeInTheDocument()
  })

  it('omits the footer separator when there are no menu items', async () => {
    const user = userEvent.setup()

    render(
      <RowActionsMenu triggerLabel="Open actions" items={[]} footer={<div>Campaign footer</div>} />,
    )

    await user.click(screen.getByRole('button', { name: 'Open actions' }))

    expect(screen.queryByRole('separator')).not.toBeInTheDocument()
  })

  it('renders a footer separator when menu items precede the footer', async () => {
    const user = userEvent.setup()

    render(
      <RowActionsMenu
        triggerLabel="Open actions"
        items={[{ kind: 'action', id: 'edit', label: 'Edit', onSelect: vi.fn() }]}
        footer={<div>Campaign footer</div>}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Open actions' }))

    expect(screen.getByRole('separator')).toBeInTheDocument()
  })
})

// ---------------------------------------------------------------------------
// Extended table behavior
// ---------------------------------------------------------------------------

describe('DataTable — extended behavior', () => {
  it('renders a custom empty state', () => {
    renderTable({
      data: [],
      emptyState: () => <span>No available classes match these filters.</span>,
    })
    expect(screen.getByText('No available classes match these filters.')).toBeInTheDocument()
    expect(screen.queryByText('No results.')).not.toBeInTheDocument()
  })

  it('applies getRowClassName to body rows', () => {
    renderTable({
      getRowClassName: (row) => (row.original.active ? undefined : 'unavailable-row'),
    })

    const bodyRows = screen.getAllByRole('row').slice(1)
    expect(bodyRows.some((row) => row.classList.contains('unavailable-row'))).toBe(true)
  })

  it('applies getCellClassName to body cells', () => {
    renderTable({
      getCellClassName: (cell) => (cell.row.original.active ? undefined : `cell-${cell.column.id}`),
    })

    const inactiveCell = document.querySelector('td.cell-name')
    expect(inactiveCell).toBeTruthy()
  })
})

// ---------------------------------------------------------------------------
// Accessibility
// ---------------------------------------------------------------------------

describe('DataTable — accessibility', () => {
  itAxe('has no axe violations', async () => {
    const { container } = renderTable()
    await expectNoAxeViolations(container)
  })

  itAxe('has no axe violations with row selection enabled', async () => {
    const { container } = renderTable({ enableRowSelection: true })
    await expectNoAxeViolations(container)
  })

  itAxe('has no axe violations with the column panel open', async () => {
    const user = userEvent.setup()
    const { container } = renderTable()
    await user.click(screen.getByRole('button', { name: /columns/i }))
    await expectNoAxeViolations(container)
  })
})
