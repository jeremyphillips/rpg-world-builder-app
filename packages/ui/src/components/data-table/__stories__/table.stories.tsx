import type { Meta, StoryObj } from '@storybook/react-vite'

import { ClassReferenceTable } from '../../../stories/semantic-classes/class-reference-table'
import {
  TABLE_COMPACT_CLASS_SPECS,
  UI_TABLE_COMPACT_CELL_CLASS,
  UI_TABLE_COMPACT_COL_HEAD_CLASS,
  UI_TABLE_COMPACT_STICKY_CELL_CLASS,
  UI_TABLE_COMPACT_STICKY_HEAD_CLASS,
} from '../table-compact.styles'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../table'

const meta = {
  title: 'Primitives/Table',
  component: Table,
  parameters: { layout: 'padded', semanticClasses: true },
} satisfies Meta<typeof Table>

export default meta

type Story = StoryObj<typeof meta>

export const PaintedDefault: Story = {
  render: () => (
    <Table className="ui-table--fixed">
      <TableHeader>
        <TableRow paint="default">
          <TableHead paint="default" scope="col">
            Level
          </TableHead>
          <TableHead paint="default" scope="col">
            Proficiency bonus
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow paint="default">
          <TableCell paint="default">1</TableCell>
          <TableCell paint="default">+2</TableCell>
        </TableRow>
        <TableRow paint="default">
          <TableCell paint="default">5</TableCell>
          <TableCell paint="default">+3</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
}

export const CompactSingleClass: Story = {
  name: 'Compact (ui-table-compact)',
  render: () => (
    <Table className="ui-table--fixed">
      <TableHeader>
        <TableRow>
          <TableHead paint="none" scope="col" className={UI_TABLE_COMPACT_STICKY_HEAD_CLASS}>
            Level
          </TableHead>
          <TableHead paint="none" scope="col" className={UI_TABLE_COMPACT_COL_HEAD_CLASS}>
            Cantrips
          </TableHead>
          <TableHead paint="none" scope="col" className={UI_TABLE_COMPACT_COL_HEAD_CLASS}>
            Spells
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow className="group">
          <TableHead paint="none" scope="row" className={UI_TABLE_COMPACT_STICKY_CELL_CLASS}>
            1
          </TableHead>
          <TableCell paint="none" className={UI_TABLE_COMPACT_CELL_CLASS}>
            3
          </TableCell>
          <TableCell paint="none" className={UI_TABLE_COMPACT_CELL_CLASS}>
            2
          </TableCell>
        </TableRow>
        <TableRow className="group">
          <TableHead paint="none" scope="row" className={UI_TABLE_COMPACT_STICKY_CELL_CLASS}>
            2
          </TableHead>
          <TableCell paint="none" className={UI_TABLE_COMPACT_CELL_CLASS}>
            3
          </TableCell>
          <TableCell paint="none" className={UI_TABLE_COMPACT_CELL_CLASS}>
            3
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
}

export const CompactClassReference: Story = {
  tags: ['control-parity'],
  parameters: { semanticClasses: true },
  render: () => (
    <ClassReferenceTable
      rows={TABLE_COMPACT_CLASS_SPECS.map((spec) => ({
        key: spec.key,
        sample: <span data-semantic-class-target>{spec.useCase}</span>,
        propsLabel: spec.key,
        className: spec.className,
        keyValues: spec.className,
        useCase: spec.useCase,
      }))}
    />
  ),
}
