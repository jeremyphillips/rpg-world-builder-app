import { describe, expect, it, vi } from 'vitest'

import * as mongoTransaction from '../../lib/mongo-transaction'

import { makeTestCampaign } from '../../test/fixtures/campaigns'
import { makeTestUser } from '../../test/fixtures/users'
import { useIntegrationDb } from '../../test/setup/integration-db'
import {
  acceptCampaignInvite,
  computeInviteExpiresAt,
  createInviteRecord,
  generateInviteToken,
  hashInviteToken,
} from '../campaign-invite'
import { CampaignInviteModel } from '../campaign-invite/campaign-invite.model'
import { createPcRecord } from '../character'
import { minimalStandalonePcInput } from '../../test/fixtures/characters'
import { createOrConfirmPlayerMembership } from './participation/create-or-confirm-player-membership'
import { CampaignMembershipModel } from './campaign-membership.model'
import { removeIncompleteCampaignMember } from './remove-incomplete-campaign-member.service'

useIntegrationDb()

describe('removeIncompleteCampaignMember', () => {
  it('removes an incomplete PC membership and revokes their accepted invite', async () => {
    const { id: campaignId, owner } = await makeTestCampaign()
    const player = await makeTestUser({ email: 'remove-player@example.com' })
    const rawToken = generateInviteToken()

    const invite = await createInviteRecord({
      campaignId,
      email: player.email,
      normalizedEmail: player.email.toLowerCase(),
      tokenHash: hashInviteToken(rawToken),
      expiresAt: computeInviteExpiresAt(),
      invitedByUserId: owner.id,
    })

    await acceptCampaignInvite({
      rawToken,
      userId: player.id,
      userEmail: player.email,
    })

    const membership = await CampaignMembershipModel.findOne({
      campaignId,
      userId: player.id,
    }).lean()

    await removeIncompleteCampaignMember({
      campaignId,
      membershipId: String(membership!._id),
      removedByUserId: owner.id,
    })

    const remainingMembership = await CampaignMembershipModel.findOne({
      campaignId,
      userId: player.id,
    }).lean()
    expect(remainingMembership).toBeNull()

    const revokedInvite = await CampaignInviteModel.findById(invite.id).lean()
    expect(revokedInvite?.status).toBe('revoked')
  })

  it('rejects removal when the member already controls a character', async () => {
    const { id: campaignId, owner } = await makeTestCampaign()
    const player = await makeTestUser({ email: 'active-player@example.com' })

    await createOrConfirmPlayerMembership({
      campaignId,
      userId: player.id,
      joinedAt: new Date(),
      sourceInviteId: 'test-source-invite',
    })

    const character = await createPcRecord(minimalStandalonePcInput, player.id)

    const membership = await CampaignMembershipModel.findOne({
      campaignId,
      userId: player.id,
    }).lean()
    await CampaignMembershipModel.updateOne(
      { _id: membership!._id },
      { $set: { controlledCharacterId: character.id } },
    )

    await expect(
      removeIncompleteCampaignMember({
        campaignId,
        membershipId: String(membership!._id),
        removedByUserId: owner.id,
      }),
    ).rejects.toMatchObject({ status: 409 })
  })

  it('rejects removal when control was assigned before the delete precondition', async () => {
    const { id: campaignId, owner } = await makeTestCampaign()
    const player = await makeTestUser({ email: 'race-remove-player@example.com' })
    const rawToken = generateInviteToken()

    const invite = await createInviteRecord({
      campaignId,
      email: player.email,
      normalizedEmail: player.email.toLowerCase(),
      tokenHash: hashInviteToken(rawToken),
      expiresAt: computeInviteExpiresAt(),
      invitedByUserId: owner.id,
    })

    await acceptCampaignInvite({
      rawToken,
      userId: player.id,
      userEmail: player.email,
    })

    const membership = await CampaignMembershipModel.findOne({
      campaignId,
      userId: player.id,
    }).lean()

    const character = await createPcRecord(minimalStandalonePcInput, player.id)
    await CampaignMembershipModel.updateOne(
      { _id: membership!._id },
      { $set: { controlledCharacterId: character.id } },
    )

    await expect(
      removeIncompleteCampaignMember({
        campaignId,
        membershipId: String(membership!._id),
        removedByUserId: owner.id,
      }),
    ).rejects.toMatchObject({ status: 409 })

    const remainingMembership = await CampaignMembershipModel.findOne({
      campaignId,
      userId: player.id,
    }).lean()
    expect(remainingMembership).not.toBeNull()

    const inviteAfter = await CampaignInviteModel.findById(invite.id).lean()
    expect(inviteAfter?.status).toBe('accepted')
  })

  it('rejects removal when transactions are unavailable', async () => {
    const { id: campaignId, owner } = await makeTestCampaign()
    const player = await makeTestUser({ email: 'tx-disabled-remove@example.com' })
    const rawToken = generateInviteToken()

    await createInviteRecord({
      campaignId,
      email: player.email,
      normalizedEmail: player.email.toLowerCase(),
      tokenHash: hashInviteToken(rawToken),
      expiresAt: computeInviteExpiresAt(),
      invitedByUserId: owner.id,
    })

    await acceptCampaignInvite({
      rawToken,
      userId: player.id,
      userEmail: player.email,
    })

    const membership = await CampaignMembershipModel.findOne({
      campaignId,
      userId: player.id,
    }).lean()

    const membershipCountBefore = await CampaignMembershipModel.countDocuments({
      campaignId,
      userId: player.id,
    })

    vi.spyOn(mongoTransaction, 'areMongoTransactionsEnabled').mockReturnValue(false)

    await expect(
      removeIncompleteCampaignMember({
        campaignId,
        membershipId: String(membership!._id),
        removedByUserId: owner.id,
      }),
    ).rejects.toMatchObject({ status: 503, code: 'transactions_unavailable' })

    expect(await CampaignMembershipModel.countDocuments({ campaignId, userId: player.id })).toBe(
      membershipCountBefore,
    )

    const acceptedInviteCount = await CampaignInviteModel.countDocuments({
      campaignId,
      acceptedByUserId: player.id,
      status: 'accepted',
    })
    expect(acceptedInviteCount).toBe(1)
  })
})
