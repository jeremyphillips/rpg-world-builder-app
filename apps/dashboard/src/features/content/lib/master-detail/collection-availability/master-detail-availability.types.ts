import type { AvailabilityBroadStatusLabel } from '@/lib/campaign-availability/availability-status-summary.lib'

import { resolveBroadAvailabilityPresentation } from '../../campaign-access/broad-availability-summary.lib'

export type MasterDetailAvailabilityPresentation = {
  /** Stable identity for filter and selection — domain id or RHF field id. */
  rowId: string
  isAvailable: boolean
  /** Broad header: shared Available / Unavailable copy. */
  statusLabel: AvailabilityBroadStatusLabel
}

export function buildMasterDetailAvailabilityPresentation(
  rowId: string,
  isAvailable: boolean,
): MasterDetailAvailabilityPresentation {
  const broad = resolveBroadAvailabilityPresentation(isAvailable)
  return {
    rowId,
    isAvailable,
    statusLabel: broad.statusLabel,
  }
}
