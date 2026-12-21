import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'

import { UI_TABLE_COMPACT_READ_ONLY_FRAME_CLASS } from '../table-compact.styles'
import { Table, TableCell, TableHead, TableRow } from '../table'

describe('Table paint prop', () => {
  it('TableHead merges className only when paint is omitted', () => {
    const { container } = render(<TableHead className="foo">Level</TableHead>)
    const head = container.querySelector('th')
    expect(head).toHaveClass('foo')
    expect(head).not.toHaveClass('ui-table__head')
  })

  it('TableHead emits ui-table__head when paint is default', () => {
    const { container } = render(
      <TableHead paint="default" className="foo">
        Level
      </TableHead>,
    )
    const head = container.querySelector('th')
    expect(head).toHaveClass('ui-table__head', 'foo')
  })

  it('TableCell merges className only when paint is none', () => {
    const { container } = render(
      <TableCell paint="none" className="bar">
        1
      </TableCell>,
    )
    const cell = container.querySelector('td')
    expect(cell).toHaveClass('bar')
    expect(cell).not.toHaveClass('ui-table__cell')
  })

  it('TableCell emits ui-table__cell when paint is default', () => {
    const { container } = render(
      <TableCell paint="default" className="bar">
        1
      </TableCell>,
    )
    const cell = container.querySelector('td')
    expect(cell).toHaveClass('ui-table__cell', 'bar')
  })

  it('TableRow emits ui-table__row when paint is default', () => {
    const { container } = render(
      <TableRow paint="default" className="baz">
        <td />
      </TableRow>,
    )
    const row = container.querySelector('tr')
    expect(row).toHaveClass('ui-table__row', 'baz')
  })

  it('TableRow omits ui-table__row by default', () => {
    const { container } = render(
      <TableRow className="baz">
        <td />
      </TableRow>,
    )
    const row = container.querySelector('tr')
    expect(row).toHaveClass('baz')
    expect(row).not.toHaveClass('ui-table__row')
  })

  it('Table merges wrapClassName onto ui-table-wrap', () => {
    const { container } = render(
      <Table wrapClassName={UI_TABLE_COMPACT_READ_ONLY_FRAME_CLASS}>
        <tbody>
          <tr>
            <td>a</td>
          </tr>
        </tbody>
      </Table>,
    )
    expect(container.querySelector('.ui-table-wrap')).toHaveClass(
      UI_TABLE_COMPACT_READ_ONLY_FRAME_CLASS,
    )
  })
})
