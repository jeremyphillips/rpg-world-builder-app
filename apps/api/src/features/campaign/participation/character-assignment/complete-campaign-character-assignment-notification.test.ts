import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  acceptCampaignInvite,
  computeInviteExpiresAt,
  createInviteRecord,
  generateInviteToken,
  hashInviteToken,
} from '../../../campaign-invite'
import { createPcRecord } from '../../../character'
import { makeTestCampaign } from '../../../../test/fixtures/campaigns'
import { minimalStandalonePcInput } from '../../../../test/fixtures/characters'
import { makeTestUser } from '../../../../test/fixtures/users'
import { useIntegrationDb } from '../../../../test/setup/integration-db'
import * as memberAssignedNotification from '../../../notification/campaign-member-assigned-notification.lib'
import { completeCampaignCharacterAssignment } from './complete-campaign-character-assignment.lib'
import { CampaignMembershipModel } from '../../campaign-membership.model'

useIntegrationDb()

afterEach(() => {
  vi.restoreAllMocks()
})

async function acceptInviteForPlayer(
  campaignId: string,
  ownerId: string,
  player: { id: string; email: string },
) {
  const rawToken = generateInviteToken()
  await createInviteRecord({
    campaignId,
    email: player.email,
    normalizedEmail: player.email,
    tokenHash: hashInviteToken(rawToken),
    expiresAt: computeInviteExpiresAt(),
    invitedByUserId: ownerId,
  })

  await acceptCampaignInvite({
    rawToken,
    userId: player.id,
    userEmail: player.email,
  })
}

describe('completeCampaignCharacterAssignment notification side effects', () => {
  it('returns applied success when publish rejects after commit', async () => {
    const { id: campaignId, owner } = await makeTestCampaign()
    const player = await makeTestUser({ email: 'publish-fail@example.com' })
    await acceptInviteForPlayer(campaignId, owner.id, player)

    const membership = await CampaignMembershipModel.findOne({
      campaignId,
      userId: player.id,
    }).lean()

    const character = await createPcRecord(minimalStandalonePcInput, player.id)
    const publishError = new Error('publish failed')

    vi.spyOn(
      memberAssignedNotification,
      'publishCampaignMemberAssignedNotification',
    ).mockRejectedValue(publishError)
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined)

    const result = await completeCampaignCharacterAssignment({
      campaignId,
      membershipId: String(membership!._id),
      userId: player.id,
      characterSource: { kind: 'existing', characterId: character.id },
    })

    expect(result).toMatchObject({
      outcome: 'applied',
      transition: 'initial',
      characterId: character.id,
    })

    await vi.waitFor(() => {
      expect(errorSpy).toHaveBeenCalledWith(
        'Failed to publish campaign member assigned notification.',
        publishError,
      )
    })
  })
})
