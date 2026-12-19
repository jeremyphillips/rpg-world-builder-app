import type { CampaignAvailabilityFilter } from '@rpg/contracts'

import {
  deriveCampaignAvailabilityScope,
  type CampaignAvailabilityScope,
} from '@/lib/overview/campaign-availability-scope.lib'

import type { MasterDetailAvailabilityPresentation } from './master-detail-availability.types'

export type MasterDetailAvailabilityFilterOptions = {
  showUnavailable: boolean
}

function masterDetailFilterValue(showUnavailable: boolean): CampaignAvailabilityFilter {
  return showUnavailable ? 'all' : 'available'
}

export function deriveMasterDetailAvailabilityScope(
  items: readonly MasterDetailAvailabilityPresentation[],
  showUnavailable: boolean,
): CampaignAvailabilityScope {
  return deriveCampaignAvailabilityScope([...items], {
    isAvailable: (row) => row.isAvailable,
    filterValue: masterDetailFilterValue(showUnavailable),
  })
}

export function filterMasterDetailItems<T extends MasterDetailAvailabilityPresentation>(
  items: readonly T[],
  options: MasterDetailAvailabilityFilterOptions,
): T[] {
  return items.filter((item) => item.isAvailable || options.showUnavailable)
}
