import { isValidObjectId } from 'mongoose'

import {
  generateInviteToken,
  hashInviteToken,
  revokeAcceptedInvitesForMemberRemoval,
} from '../campaign-invite'
import { HttpError } from '../../lib/http-error'
import { publishCampaignMemberRemovedNotification } from '../notification'
import { CampaignMembershipModel } from './campaign-membership.model'
import { loadCampaignMemberRelationshipForUser } from './membership/load-campaign-member-relationship.lib'

type MembershipRecord = {
  _id: unknown
  userId: string
  campaignRole: string
  controlledCharacterId?: string | null
  controlledCharacterIds?: string[]
}

export async function removeIncompleteCampaignMember(input: {
  campaignId: string
  membershipId: string
  removedByUserId: string
}): Promise<void> {
  if (!isValidObjectId(input.membershipId)) {
    throw new HttpError(404, 'not_found', 'Member not found.')
  }

  const membership = await CampaignMembershipModel.findOne({
    _id: input.membershipId,
    campaignId: input.campaignId,
  }).lean<MembershipRecord | null>()

  if (!membership) {
    throw new HttpError(404, 'not_found', 'Member not found.')
  }

  if (membership.userId === input.removedByUserId) {
    throw new HttpError(409, 'conflict', 'You cannot remove your own membership from this screen.')
  }

  if (membership.campaignRole !== 'pc') {
    throw new HttpError(409, 'conflict', 'Only player memberships can be removed.')
  }

  const loaded = await loadCampaignMemberRelationshipForUser({
    campaignId: input.campaignId,
    userId: membership.userId,
  })

  if (!loaded || loaded.health !== 'awaiting_assignment') {
    throw new HttpError(
      409,
      'conflict',
      'Only members who have not finished character setup can be removed.',
    )
  }

  const invalidatedTokenHash = hashInviteToken(generateInviteToken())
  await revokeAcceptedInvitesForMemberRemoval(
    input.campaignId,
    membership.userId,
    input.removedByUserId,
    invalidatedTokenHash,
  )

  const deleted = await CampaignMembershipModel.deleteOne({
    _id: input.membershipId,
    campaignId: input.campaignId,
  })

  if (deleted.deletedCount === 0) {
    throw new HttpError(404, 'not_found', 'Member not found.')
  }

  void publishCampaignMemberRemovedNotification({
    campaignId: input.campaignId,
    membershipId: input.membershipId,
    removedUserId: membership.userId,
    removedByUserId: input.removedByUserId,
  }).catch((error) => {
    console.error('Failed to publish campaign member removed notification.', error)
  })
}
