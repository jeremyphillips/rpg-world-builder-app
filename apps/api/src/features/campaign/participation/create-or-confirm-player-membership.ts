import { CAMPAIGN_INVITE_MEMBERSHIP_ROLE } from '@rpg/contracts'

import { HttpError } from '../../../lib/http-error'
import type { WithMongoSession } from '../../../lib/mongo-session'
import { CampaignMembershipModel } from '../campaign-membership.model'

export type PlayerMembershipResult = {
  id: string
  role: typeof CAMPAIGN_INVITE_MEMBERSHIP_ROLE
  created: boolean
}

export async function createOrConfirmPlayerMembership({
  campaignId,
  userId,
  joinedAt,
  sourceInviteId,
  session,
}: {
  campaignId: string
  userId: string
  joinedAt: Date
  sourceInviteId: string
  session?: WithMongoSession['session']
}): Promise<PlayerMembershipResult> {
  const existing = await CampaignMembershipModel.findOne({ campaignId, userId })
    .session(session ?? null)
    .lean()

  if (existing) {
    if (existing.campaignRole !== CAMPAIGN_INVITE_MEMBERSHIP_ROLE) {
      throw new HttpError(
        409,
        'conflict',
        'This account already has a non-player role in this campaign.',
      )
    }

    const updates: { joinedAt?: Date; sourceInviteId: string } = { sourceInviteId }
    if (!existing.joinedAt) {
      updates.joinedAt = joinedAt
    }

    await CampaignMembershipModel.updateOne({ _id: existing._id }, { $set: updates }, { session })

    return {
      id: String(existing._id),
      role: CAMPAIGN_INVITE_MEMBERSHIP_ROLE,
      created: false,
    }
  }

  const created = await CampaignMembershipModel.create(
    [
      {
        campaignId,
        userId,
        campaignRole: CAMPAIGN_INVITE_MEMBERSHIP_ROLE,
        controlledCharacterId: null,
        invitedAt: joinedAt,
        joinedAt,
        sourceInviteId,
      },
    ],
    { session },
  )
  const doc = created[0]
  if (!doc) {
    throw new HttpError(500, 'internal_error', 'Failed to create campaign membership.')
  }

  return {
    id: String(doc._id),
    role: CAMPAIGN_INVITE_MEMBERSHIP_ROLE,
    created: true,
  }
}

export async function findCampaignMembershipByCampaignAndUser(campaignId: string, userId: string) {
  return CampaignMembershipModel.findOne({ campaignId, userId }).lean()
}
