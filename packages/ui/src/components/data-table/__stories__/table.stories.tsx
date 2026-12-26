import type { Meta, StoryObj } from '@storybook/react-vite'

import { ClassReferenceTable } from '../../../stories/semantic-classes/class-reference-table'
import { TABLE_COMPACT_CLASS_SPECS } from '../table-compact.styles'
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
          <TableHead paint="none" scope="col" className="ui-table-compact__sticky-head">
            Level
          </TableHead>
          <TableHead paint="none" scope="col" className="ui-table-compact__col-head">
            Cantrips
          </TableHead>
          <TableHead paint="none" scope="col" className="ui-table-compact__col-head">
            Spells
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow className="group">
          <TableHead paint="none" scope="row" className="ui-table-compact__sticky-cell">
            1
          </TableHead>
          <TableCell paint="none" className="ui-table-compact__cell">
            3
          </TableCell>
          <TableCell paint="none" className="ui-table-compact__cell">
            2
          </TableCell>
        </TableRow>
        <TableRow className="group">
          <TableHead paint="none" scope="row" className="ui-table-compact__sticky-cell">
            2
          </TableHead>
          <TableCell paint="none" className="ui-table-compact__cell">
            3
          </TableCell>
          <TableCell paint="none" className="ui-table-compact__cell">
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
