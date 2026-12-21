import * as React from 'react'

import { cn } from '../../lib/utils'
import { textVariants } from '../typography/text.variants'

export type TablePaint = 'none' | 'default'

type TableProps = React.HTMLAttributes<HTMLTableElement> & {
  /** Merged onto `ui-table-wrap` (e.g. read-only compact frame chrome). */
  wrapClassName?: string
}

const Table = React.forwardRef<HTMLTableElement, TableProps>(
  ({ className, wrapClassName, ...props }, ref) => (
    <div className={cn('ui-table-wrap', wrapClassName)}>
      <table ref={ref} className={cn('ui-table', className)} {...props} />
    </div>
  ),
)
Table.displayName = 'Table'

const TableHeader = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <thead ref={ref} className={cn('ui-table__header', className)} {...props} />
))
TableHeader.displayName = 'TableHeader'

const TableBody = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tbody ref={ref} className={cn('ui-table__body', className)} {...props} />
))
TableBody.displayName = 'TableBody'

const TableFooter = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tfoot ref={ref} className={cn('ui-table__footer', className)} {...props} />
))
TableFooter.displayName = 'TableFooter'

const TableRow = React.forwardRef<
  HTMLTableRowElement,
  React.HTMLAttributes<HTMLTableRowElement> & { paint?: TablePaint }
>(({ className, paint = 'none', ...props }, ref) => (
  <tr ref={ref} className={cn(paint === 'default' && 'ui-table__row', className)} {...props} />
))
TableRow.displayName = 'TableRow'

const TableHead = React.forwardRef<
  HTMLTableCellElement,
  React.ThHTMLAttributes<HTMLTableCellElement> & { paint?: TablePaint }
>(({ className, paint = 'none', ...props }, ref) => (
  <th ref={ref} className={cn(paint === 'default' && 'ui-table__head', className)} {...props} />
))
TableHead.displayName = 'TableHead'

const TableCell = React.forwardRef<
  HTMLTableCellElement,
  React.TdHTMLAttributes<HTMLTableCellElement> & { paint?: TablePaint }
>(({ className, paint = 'none', ...props }, ref) => (
  <td ref={ref} className={cn(paint === 'default' && 'ui-table__cell', className)} {...props} />
))
TableCell.displayName = 'TableCell'

const TableCaption = React.forwardRef<
  HTMLTableCaptionElement,
  React.HTMLAttributes<HTMLTableCaptionElement>
>(({ className, ...props }, ref) => (
  <caption
    ref={ref}
    className={cn('ui-table__caption', textVariants({ variant: 'supporting' }), className)}
    {...props}
  />
))
TableCaption.displayName = 'TableCaption'

export { Table, TableHeader, TableBody, TableFooter, TableHead, TableRow, TableCell, TableCaption }
