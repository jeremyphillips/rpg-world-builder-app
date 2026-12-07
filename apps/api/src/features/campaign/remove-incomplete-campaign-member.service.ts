import { isValidObjectId } from 'mongoose'

import {
  generateInviteToken,
  hashInviteToken,
  revokeAcceptedInvitesForMemberRemoval,
} from '../campaign-invite'
import { HttpError } from '../../lib/http-error'
import { areMongoTransactionsEnabled, runInTransaction } from '../../lib/mongo-transaction'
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

function assertRelationshipTransactionsEnabled(): void {
  if (!areMongoTransactionsEnabled()) {
    throw new HttpError(
      503,
      'transactions_unavailable',
      'Campaign relationship writes require MongoDB transactions.',
    )
  }
}

const INCOMPLETE_MEMBER_REMOVAL_CONFLICT_MESSAGE =
  'Only members who have not finished character setup can be removed.'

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
    throw new HttpError(409, 'conflict', INCOMPLETE_MEMBER_REMOVAL_CONFLICT_MESSAGE)
  }

  assertRelationshipTransactionsEnabled()

  const invalidatedTokenHash = hashInviteToken(generateInviteToken())

  await runInTransaction(async (session) => {
    const loadedInTransaction = await loadCampaignMemberRelationshipForUser({
      campaignId: input.campaignId,
      userId: membership.userId,
    })

    if (!loadedInTransaction || loadedInTransaction.health !== 'awaiting_assignment') {
      throw new HttpError(409, 'conflict', INCOMPLETE_MEMBER_REMOVAL_CONFLICT_MESSAGE)
    }

    await revokeAcceptedInvitesForMemberRemoval(
      input.campaignId,
      membership.userId,
      input.removedByUserId,
      invalidatedTokenHash,
      { session },
    )

    const deleted = await CampaignMembershipModel.deleteOne({
      _id: input.membershipId,
      campaignId: input.campaignId,
      controlledCharacterId: null,
    }).session(session)

    if (deleted.deletedCount === 0) {
      throw new HttpError(
        409,
        'conflict',
        'Member setup state changed before removal could complete.',
      )
    }
  })

  void publishCampaignMemberRemovedNotification({
    campaignId: input.campaignId,
    membershipId: input.membershipId,
    removedUserId: membership.userId,
    removedByUserId: input.removedByUserId,
  }).catch((error) => {
    console.error('Failed to publish campaign member removed notification.', error)
  })
}
