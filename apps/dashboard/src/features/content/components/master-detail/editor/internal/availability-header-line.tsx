import { InlineInactiveStatus } from '@rpg/ui'

import type { MasterDetailAvailabilityPresentation } from '../../../../lib/master-detail/collection-availability/master-detail-availability.types'

export interface MasterDetailAvailabilityHeaderLineProps {
  availability: MasterDetailAvailabilityPresentation
}

/** Legacy presentation helper — unavailable rows only (no positive availability chrome). */
export function MasterDetailAvailabilityHeaderLine({
  availability,
}: MasterDetailAvailabilityHeaderLineProps) {
  if (availability.isAvailable) return null

  return <InlineInactiveStatus label={availability.statusLabel} size="sm" />
}
