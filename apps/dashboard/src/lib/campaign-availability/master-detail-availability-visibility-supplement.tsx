import type { ReactNode } from 'react'

import type { MasterDetailCampaignAvailabilityFilter } from '@rpg/contracts'

import type { CampaignAvailabilityScope } from '@/lib/overview/campaign-availability-scope.lib'

import { resolveAvailabilityVisibilitySummary } from './availability-visibility-summary.lib'
import { AvailabilityVisibilitySupplement } from './availability-visibility-supplement'

export type MasterDetailAvailabilityVisibilitySupplementInput = {
  scope: Pick<CampaignAvailabilityScope, 'availableCount' | 'unavailableCount'>
  mode: MasterDetailCampaignAvailabilityFilter
  onModeChange: (next: MasterDetailCampaignAvailabilityFilter) => void
}

/** Master-detail panel visibility line — one supplement per rail, omitted when all are available. */
export function buildMasterDetailAvailabilityVisibilitySupplement(
  input: MasterDetailAvailabilityVisibilitySupplementInput,
): ReactNode | null {
  const resolved = resolveAvailabilityVisibilitySummary({
    mode: input.mode,
    unavailableCount: input.scope.unavailableCount,
    availableCount: input.scope.availableCount,
  })
  if (!resolved) return null

  return (
    <AvailabilityVisibilitySupplement
      compactCount
      summary={resolved}
      onAction={() => input.onModeChange(resolved.nextMode)}
    />
  )
}
