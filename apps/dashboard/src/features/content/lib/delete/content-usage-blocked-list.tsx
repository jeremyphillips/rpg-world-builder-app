import type { ContentUsageBlocker } from '@rpg/contracts'

import {
  UsageBlockedList,
  type UsageBlockedListInset,
} from '@/lib/usage-blocked/usage-blocked-list'

export interface ContentUsageBlockedListProps {
  blockers: ContentUsageBlocker[]
  campaignId?: string
  inset?: UsageBlockedListInset
}

export function ContentUsageBlockedList({
  blockers,
  campaignId,
  inset,
}: ContentUsageBlockedListProps) {
  return <UsageBlockedList blockers={blockers} campaignId={campaignId} inset={inset} />
}
