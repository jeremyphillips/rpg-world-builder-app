import { afterEach, describe, expect, it, vi } from 'vitest'

import { makeTestCampaign } from '../../test/fixtures/campaigns'
import { makeTestUser } from '../../test/fixtures/users'
import { useIntegrationDb } from '../../test/setup/integration-db'
import { CampaignMembershipModel } from '../campaign/campaign-membership.model'
import * as publishNotificationService from './publish-notification.service'
import { publishCampaignMemberAssignedNotification } from './campaign-member-assigned-notification.lib'

useIntegrationDb()

afterEach(() => {
  vi.restoreAllMocks()
})

describe('publishCampaignMemberAssignedNotification', () => {
  it('targets manage roles excluding the actor and no-ops when none remain', async () => {
    const { id: campaignId, owner } = await makeTestCampaign()
    const coOwner = await makeTestUser({ email: 'lib-co-owner@example.com' })
    const ownerActor = owner

    await CampaignMembershipModel.create({
      campaignId,
      userId: coOwner.id,
      campaignRole: 'co-owner',
      controlledCharacterId: null,
      invitedAt: new Date(),
      joinedAt: new Date(),
    })

    const publishSpy = vi.spyOn(publishNotificationService, 'publishNotification')

    await publishCampaignMemberAssignedNotification({
      campaignId,
      membershipId: 'membership-actor-owner',
      characterId: 'character-1',
      memberUserId: ownerActor.id,
      actorUserId: ownerActor.id,
    })

    expect(publishSpy).toHaveBeenCalledOnce()
    expect(publishSpy.mock.calls[0]?.[0].recipientUserIds).toEqual([coOwner.id])

    publishSpy.mockClear()

    const player = await makeTestUser({ email: 'lib-player@example.com', displayName: 'Casey' })
    await publishCampaignMemberAssignedNotification({
      campaignId,
      membershipId: 'membership-player',
      characterId: 'character-2',
      memberUserId: player.id,
      actorUserId: player.id,
    })

    expect(publishSpy).toHaveBeenCalledOnce()
    expect(publishSpy.mock.calls[0]?.[0]).toMatchObject({
      type: 'campaign.member.assigned',
      recipientUserIds: expect.arrayContaining([owner.id, coOwner.id]),
    })
    expect(publishSpy.mock.calls[0]?.[0].recipientUserIds).not.toContain(player.id)
  })
})
