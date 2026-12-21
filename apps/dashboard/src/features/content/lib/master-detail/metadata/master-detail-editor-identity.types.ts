import type { MasterDetailAvailabilityCapability } from '../availability/master-detail-availability-capability.types'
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
