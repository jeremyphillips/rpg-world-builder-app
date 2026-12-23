import type {
  MasterDetailAvailabilityCapability,
  MasterDetailAvailabilityRecovery,
} from '../availability/master-detail-availability-capability.types'
import { MASTER_DETAIL_UNSUPPORTED_AVAILABILITY_CAPABILITY } from '../availability/master-detail-availability-capability.types'
import type { MasterDetailItemMeta } from './master-detail-item-meta'
import type { MasterDetailInlineTitle } from './master-detail-inline-title.types'

export type MasterDetailEditorIdentity = {
  title: string
  /** Stable RHF field id; remounts the inline title editor when selection changes. */
  rowKey?: string
  /** When true, add acquisition is deferred to inline title (row hydration or initial edit). */
  acquisitionAwaitingTitleResolution?: boolean
  meta?: MasterDetailItemMeta
  /** Derived original name, shown in the detail caption while a custom name is stored. */
  sourceName?: string
  deletable?: boolean
  /** Central availability policy for header chrome and overflow — always present. */
  availabilityCapability: MasterDetailAvailabilityCapability
  /** Distinct claim-target issue count for the selected row. */
  issueCount?: number
  /** Issues claimed by the row itself, shown beside the count. */
  headerIssues?: readonly { path: string; message: string }[]
  inlineTitle?: MasterDetailInlineTitle
}

export function masterDetailEditorIdentityWithoutAvailability(
  input: Omit<MasterDetailEditorIdentity, 'availabilityCapability'> &
    Partial<Pick<MasterDetailEditorIdentity, 'availabilityCapability'>>,
): MasterDetailEditorIdentity {
  return {
    ...input,
    availabilityCapability:
      input.availabilityCapability ?? MASTER_DETAIL_UNSUPPORTED_AVAILABILITY_CAPABILITY,
  }
}

function masterDetailAvailabilityRecoveriesEqual(
  a: MasterDetailAvailabilityRecovery | undefined,
  b: MasterDetailAvailabilityRecovery | undefined,
): boolean {
  if (a === b) return true
  if (!a || !b) return false
  return a.kind === b.kind && a.label === b.label
}

function masterDetailAvailabilityCapabilitiesEqual(
  a: MasterDetailAvailabilityCapability,
  b: MasterDetailAvailabilityCapability,
): boolean {
  if (a.kind !== b.kind) return false
  if (a.kind === 'unsupported' || b.kind === 'unsupported') {
    return a.kind === 'unsupported' && b.kind === 'unsupported'
  }

  const presentationA = a.presentation
  const presentationB = b.presentation
  if (
    presentationA.rowId !== presentationB.rowId ||
    presentationA.isAvailable !== presentationB.isAvailable ||
    presentationA.statusLabel !== presentationB.statusLabel
  ) {
    return false
  }

  if (a.kind === 'restricted' && b.kind === 'restricted') return true

  if (a.kind === 'boolean' && b.kind === 'boolean') {
    return (
      a.checked === b.checked && masterDetailAvailabilityRecoveriesEqual(a.recovery, b.recovery)
    )
  }

  if (a.kind === 'access-settings' && b.kind === 'access-settings') {
    return masterDetailAvailabilityRecoveriesEqual(a.recovery, b.recovery)
  }

  return false
}

function masterDetailInlineTitlesEqual(
  a: MasterDetailInlineTitle | undefined,
  b: MasterDetailInlineTitle | undefined,
): boolean {
  if (a === b) return true
  if (!a || !b) return false
  return (
    a.field === b.field &&
    a.fallback === b.fallback &&
    a.placeholder === b.placeholder &&
    a.mode === b.mode &&
    a.initialEdit === b.initialEdit &&
    a.resetLabel === b.resetLabel &&
    a.detachLabel === b.detachLabel
  )
}

function masterDetailItemMetasEqual(
  a: MasterDetailItemMeta | undefined,
  b: MasterDetailItemMeta | undefined,
): boolean {
  if (a === b) return true
  if (!a || !b) return false
  return (
    a.provenance === b.provenance &&
    a.persistence === b.persistence &&
    a.sectionId === b.sectionId &&
    a.captionContentKey === b.captionContentKey &&
    JSON.stringify(a.captionFacts) === JSON.stringify(b.captionFacts)
  )
}

function masterDetailHeaderIssuesEqual(
  a: readonly { path: string; message: string }[] | undefined,
  b: readonly { path: string; message: string }[] | undefined,
): boolean {
  if (a === b) return true
  if (!a || !b) return false
  if (a.length !== b.length) return false
  return a.every((issue, index) => {
    const other = b[index]
    return issue.path === other?.path && issue.message === other?.message
  })
}

/** Observable identity fields only — ignores handler refs on availability capability. */
export function masterDetailEditorIdentitiesEqual(
  a: MasterDetailEditorIdentity,
  b: MasterDetailEditorIdentity,
): boolean {
  return (
    a.title === b.title &&
    a.rowKey === b.rowKey &&
    a.acquisitionAwaitingTitleResolution === b.acquisitionAwaitingTitleResolution &&
    a.sourceName === b.sourceName &&
    a.deletable === b.deletable &&
    a.issueCount === b.issueCount &&
    masterDetailItemMetasEqual(a.meta, b.meta) &&
    masterDetailHeaderIssuesEqual(a.headerIssues, b.headerIssues) &&
    masterDetailInlineTitlesEqual(a.inlineTitle, b.inlineTitle) &&
    masterDetailAvailabilityCapabilitiesEqual(a.availabilityCapability, b.availabilityCapability)
  )
}
