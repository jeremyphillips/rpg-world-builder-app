import type { CampaignAvailabilityFilter } from '@rpg/contracts'
import type { FilterFieldId } from '@rpg/ui/filters'

import { createAvailabilityVisibilityItems } from '@/lib/campaign-availability/create-availability-visibility-items'
import { resolveAvailabilityVisibilitySummary } from '@/lib/campaign-availability/availability-visibility-summary.lib'
import type { ResultSummarySupplement } from '@/lib/data-table/overview-result-summary'

import type { CampaignAvailabilityScope } from './campaign-availability-scope.lib'
/** Filter field id for the shared campaign availability equals filter. */
export const CAMPAIGN_AVAILABILITY_FILTER_FIELD_ID = 'campaignAvailability' as const

type FilterNoticeActions<TFilters> = {
  setFilterValue: (
    id: FilterFieldId<TFilters>,
    value: TFilters[FilterFieldId<TFilters>],
    options?: { history?: 'push' },
  ) => void
}

/** Visibility supplement for rows hidden or revealed by the availability filter. */
export function buildOverviewAvailabilitySupplement<TFilters>({
  scope,
  campaignAvailability,
  campaignAvailabilityFilterId,
  actions,
}: {
  scope: Pick<CampaignAvailabilityScope, 'unavailableCount'>
  campaignAvailability: CampaignAvailabilityFilter
  campaignAvailabilityFilterId: FilterFieldId<TFilters>
  actions: FilterNoticeActions<TFilters>
}): ResultSummarySupplement | null {
  const resolved = resolveAvailabilityVisibilitySummary({
    mode: campaignAvailability,
    unavailableCount: scope.unavailableCount,
  })
  if (!resolved) return null

  return {
    items: createAvailabilityVisibilityItems({
      compactCount: true,
      summary: resolved,
      onAction: () =>
        actions.setFilterValue(
          campaignAvailabilityFilterId,
          resolved.nextMode as TFilters[FilterFieldId<TFilters>],
          { history: 'push' },
        ),
    }),
  }
}
