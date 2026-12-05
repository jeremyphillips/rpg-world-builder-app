import { cn, tableHeaderRowVariants } from '@rpg/ui'

// ---------------------------------------------------------------------------
// Values grid — a bordered group that reads as a real table. The outer
// container owns border and radius; the header row uses the shared table header
// band token; body rows stay compact with restrained separators. Wide tables
// scroll horizontally inside the container instead of widening the modal or
// crushing cell controls.
// ---------------------------------------------------------------------------

export const tableBuilderValuesScrollClasses = 'overflow-x-auto'

export const tableBuilderValuesGridClasses = 'min-w-fit'

/** Authoring header row — matches {@link tableHeaderRowVariants} from `@rpg/ui`. */
export const tableBuilderValuesHeaderRowClasses = cn(
  tableHeaderRowVariants,
  'grid items-center gap-2 px-2.5 py-2 text-style-label text-muted-foreground',
)

export const tableBuilderValuesHeaderCellClasses = 'truncate'

/** Sticky level column — matches editable-grid sticky row-header pattern. */
export const tableBuilderValuesStickyLevelHeaderClasses =
  'sticky left-0 z-20 truncate bg-background shadow-[1px_0_0_0_var(--border)]'

export const tableBuilderValuesStickyLevelCellClasses =
  'sticky left-0 z-10 bg-background shadow-[1px_0_0_0_var(--border)]'

export const tableBuilderValuesRowClasses = 'grid items-center gap-2 px-2.5 py-1.5'

export const tableBuilderValuesCellClasses = 'min-w-0 space-y-1'

export const tableBuilderValuesCellErrorClasses = 'text-style-field-error'

export const tableBuilderValuesRowBlockedHintClasses = 'col-span-full text-style-caption -mt-0.5'

export const tableBuilderValuesDiceCellClasses = 'flex min-w-0 items-center gap-1'

export const tableBuilderValuesDiceCountClasses = 'w-12'

export const tableBuilderValuesDiceJoinerClasses = 'text-style-caption'

export const tableBuilderValuesActionCellClasses = 'flex justify-end'

/** Column track widths: level select, one flexible track per column, trailing action. */
export const TABLE_BUILDER_LEVEL_TRACK = '5.5rem'
export const TABLE_BUILDER_VALUE_TRACK = 'minmax(7rem, 1fr)'
export const TABLE_BUILDER_ACTION_TRACK = '2.25rem'

export function tableBuilderValuesGridTemplate(
  columnCount: number,
  includeLevel = true,
  includeActions = true,
  includeRestoreActions = false,
): string {
  const valueTracks = `repeat(${Math.max(columnCount, 1)}, ${TABLE_BUILDER_VALUE_TRACK})`
  const restoreTrack = includeRestoreActions ? ` ${TABLE_BUILDER_ACTION_TRACK}` : ''
  const actionTrack = includeActions ? ` ${TABLE_BUILDER_ACTION_TRACK}` : ''
  return includeLevel
    ? `${TABLE_BUILDER_LEVEL_TRACK} ${valueTracks}${restoreTrack}${actionTrack}`
    : `${valueTracks}${restoreTrack}${actionTrack}`
}

export const tableBuilderValuesStickyPaddingClasses = 'pb-14'

export const tableBuilderValuesLevelLabelClasses = 'text-style-supporting tabular-nums'

export const tableBuilderDerivedInputShellClasses = cn(
  'grid w-full min-w-0 items-center grid-cols-[1fr_1px_auto]',
  'rounded-md border border-input bg-input shadow-sm transition-colors hover:border-input-hover',
  'focus-within:outline-none focus-within:border-input-focus focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 focus-within:ring-offset-background',
)

export const tableBuilderDerivedInputFieldClasses = cn(
  'min-w-0 border-0 bg-transparent shadow-none rounded-l-md rounded-r-none',
  'focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0',
)

export const tableBuilderDerivedBadgeDividerClasses =
  'relative z-[1] w-px min-w-px shrink-0 self-stretch bg-border'

export const tableBuilderDerivedBadgeSegmentClasses =
  'inline-flex shrink-0 items-center rounded-l-none rounded-r-md bg-surface-faint px-2'
