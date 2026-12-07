import type {
  AdminUserCampaignListItem,
  AdminUserCampaignListQuery,
  CampaignRole,
} from '@rpg/contracts'

import { findCampaignById } from '../campaign'
import { listAdminMembershipRecordsForUser } from '../campaign/membership/campaign-membership.repository'
import { matchesTextSearchQuery } from '../../lib/text-search.lib'

type MembershipRecord = {
  campaignId: string
  campaignRole: string
  controlledCharacterId?: string | null
  controlledCharacterIds?: string[]
  invitedAt: Date
  joinedAt?: Date | null
}

export async function listAdminUserCampaigns(
  userId: string,
  query: AdminUserCampaignListQuery,
): Promise<AdminUserCampaignListItem[]> {
  const memberships = await listAdminMembershipRecordsForUser(userId, query.role)

  const items: AdminUserCampaignListItem[] = []

  for (const membership of memberships) {
    const campaign = await findCampaignById(membership.campaignId)
    if (!campaign) continue

    if (!matchesTextSearchQuery(campaign.identity.name, query.q)) continue

    const joinedAt = membership.joinedAt ?? membership.invitedAt

    items.push({
      campaign: {
        id: campaign.id,
        name: campaign.identity.name,
        createdAt: campaign.createdAt,
      },
      membership: {
        role: membership.campaignRole as CampaignRole,
        joinedAt: joinedAt.toISOString(),
        controlledCharacterCount:
          membership.controlledCharacterId !== undefined
            ? membership.controlledCharacterId
              ? 1
              : 0
            : membership.controlledCharacterIds?.length
              ? 1
              : 0,
      },
    })
  }

  return items.sort(
    (left, right) =>
      new Date(right.membership.joinedAt).getTime() - new Date(left.membership.joinedAt).getTime(),
  )
}
