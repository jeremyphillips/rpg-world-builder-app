import { listManagerUserIdsForCampaign } from '../campaign/membership/campaign-membership.repository'
import { findCampaignById } from '../campaign'
import { findSessionUserById } from '../user'
import { campaignMemberAssignedDedupeKey } from './notification-dedupe-keys'
import { publishNotification } from './publish-notification.service'

async function loadCampaignName(campaignId: string): Promise<string> {
  const campaign = await findCampaignById(campaignId)
  return campaign?.identity.name ?? 'Campaign'
}

async function loadDisplayName(userId: string, fallback: string): Promise<string> {
  const user = await findSessionUserById(userId)
  return user?.displayName?.trim() || fallback
}

export async function publishCampaignMemberAssignedNotification(input: {
  campaignId: string
  membershipId: string
  characterId: string
  memberUserId: string
  actorUserId: string
}): Promise<void> {
  const [campaignName, memberDisplayName, actorDisplayName, recipientUserIds] = await Promise.all([
    loadCampaignName(input.campaignId),
    loadDisplayName(input.memberUserId, 'A player'),
    loadDisplayName(input.actorUserId, 'A player'),
    listManagerUserIdsForCampaign(input.campaignId, input.actorUserId),
  ])

  if (recipientUserIds.length === 0) return

  await publishNotification({
    type: 'campaign.member.assigned',
    recipientUserIds,
    dedupeKey: campaignMemberAssignedDedupeKey(input.membershipId),
    payload: {
      campaignId: input.campaignId,
      campaignName,
      membershipId: input.membershipId,
      characterId: input.characterId,
      memberUserId: input.memberUserId,
      memberDisplayName,
      actorUserId: input.actorUserId,
      actorDisplayName,
    },
  })
}
