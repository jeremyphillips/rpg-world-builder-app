import {
  selectAvailabilityStatus,
  type AvailabilityBroadStatusLabel,
} from '@/lib/campaign-availability/availability-status-summary.lib'

export type BroadAvailabilityPresentation = {
  statusLabel: AvailabilityBroadStatusLabel
  indicator: 'dot' | 'inactive'
  tone: 'success' | 'warning'
}

/** Broad Available / Unavailable copy for nested master-detail headers — excludes player-access detail. */
export function resolveBroadAvailabilityPresentation(
  isAvailable: boolean,
): BroadAvailabilityPresentation {
  const status = selectAvailabilityStatus(isAvailable)
  return {
    statusLabel: status.label,
    indicator: status.indicator,
    tone: status.tone,
  }
}
