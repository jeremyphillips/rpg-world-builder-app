import type { TableBuilderColumnDraft } from './table-builder-draft'

/** Contracts-shaped column stub for formatting draft cell values without persisted ids. */
export function draftColumnToFormatDef(
  column: Pick<TableBuilderColumnDraft, 'valueType' | 'format'>,
) {
  return {
    valueType: column.valueType,
    ...(column.valueType === 'number' && column.format === 'signed'
      ? { format: 'signed' as const }
      : {}),
  }
}
