import type { MasterDetailAvailabilityCapability } from '../availability/master-detail-availability-capability.types'
import { MASTER_DETAIL_UNSUPPORTED_AVAILABILITY_CAPABILITY } from '../availability/master-detail-availability-capability.types'
import type { MasterDetailEditorIdentity } from '../metadata/master-detail-editor-identity.types'
import type { EmbeddedMasterDetailRow } from './build-embedded-master-detail-rows'
import type { EmbeddedListDisplay } from './resolve-embedded-list-display'
import { masterDetailAcquisitionAwaitingTitleResolution } from './master-detail-acquisition-awaiting-title'
import { isEmbeddedFieldArrayRowReady } from './resolve-embedded-field-array-row'
import type { MasterDetailInlineTitle } from '../metadata/master-detail-inline-title.types'

function storedTrim(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function readStoredField(row: unknown, field: string): unknown {
  if (row == null || typeof row !== 'object') return undefined
  return (row as Record<string, unknown>)[field]
}

function withAcquisitionInitialEdit(
  inlineTitle: MasterDetailInlineTitle | undefined,
  input: {
    row: unknown
    lastAddedFieldId: string | null
    selectedFieldId: string
    rowReady: boolean
  },
): MasterDetailInlineTitle | undefined {
  if (!inlineTitle || inlineTitle.mode !== 'authored') return inlineTitle
  if (input.lastAddedFieldId !== input.selectedFieldId) return inlineTitle
  if (!input.rowReady) return inlineTitle
  const stored = storedTrim(readStoredField(input.row, inlineTitle.field))
  if (stored) return inlineTitle
  return { ...inlineTitle, initialEdit: true }
}

export function buildSelectedMasterDetailIdentity(input: {
  selectedRow: EmbeddedMasterDetailRow
  row: unknown
  listDisplay: EmbeddedListDisplay
  issueCount: number
  headerIssues: readonly { path: string; message: string }[]
  availabilityCapability?: MasterDetailAvailabilityCapability
  lastAddedFieldId: string | null
}): MasterDetailEditorIdentity {
  const { resolution } = input.listDisplay
  const rowReady = isEmbeddedFieldArrayRowReady(input.row)
  const inlineTitle = withAcquisitionInitialEdit(resolution?.inlineTitle, {
    row: input.row,
    lastAddedFieldId: input.lastAddedFieldId,
    selectedFieldId: input.selectedRow.fieldId,
    rowReady,
  })
  const acquisitionAwaitingTitleResolution = masterDetailAcquisitionAwaitingTitleResolution({
    lastAddedFieldId: input.lastAddedFieldId,
    selectedFieldId: input.selectedRow.fieldId,
    inlineTitle,
    rowReady,
  })
  return {
    title: input.selectedRow.item.title,
    rowKey: input.selectedRow.fieldId,
    meta: input.selectedRow.item.meta,
    deletable: input.selectedRow.item.deletable,
    ...(resolution?.sourceName ? { sourceName: resolution.sourceName } : {}),
    ...(inlineTitle ? { inlineTitle } : {}),
    ...(acquisitionAwaitingTitleResolution ? { acquisitionAwaitingTitleResolution } : {}),
    ...(input.issueCount > 0 ? { issueCount: input.issueCount } : {}),
    ...(input.headerIssues.length > 0 ? { headerIssues: input.headerIssues } : {}),
    availabilityCapability:
      input.availabilityCapability ?? MASTER_DETAIL_UNSUPPORTED_AVAILABILITY_CAPABILITY,
  }
}
