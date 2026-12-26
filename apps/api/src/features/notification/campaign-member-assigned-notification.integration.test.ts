import { afterEach, describe, expect, it, vi } from 'vitest'

const assignControlledPcToCampaignMemberMock = vi.hoisted(() => vi.fn())

vi.mock('../campaign/participation/assign-controlled-pc.service', async (importOriginal) => {
  const actual = await importOriginal()
  const assignControlledPcToCampaignMember = actual.assignControlledPcToCampaignMember as (
    ...args: never[]
  ) => Promise<unknown>
  assignControlledPcToCampaignMemberMock.mockImplementation(assignControlledPcToCampaignMember)
  return {
    ...actual,
    assignControlledPcToCampaignMember: (...args: never[]) =>
      assignControlledPcToCampaignMemberMock(...args),
  }
})

import {
  acceptCampaignInvite,
  computeInviteExpiresAt,
  createInviteRecord,
  generateInviteToken,
  hashInviteToken,
} from '../campaign-invite'
import { completeCampaignOnboardingForUser } from '../campaign'
import {
  findCampaignMembershipLean,
  seedCampaignMembership,
  updateCampaignMembershipForTests,
} from '../../test/helpers/campaign-membership'
import { updateCampaignParticipationForTests } from '../../test/helpers/campaign-participation'
import { createPcRecord } from '../character'
import { makeTestCampaign } from '../../test/fixtures/campaigns'
import { minimalStandalonePcDraft } from '../../test/fixtures/character-builder-drafts'
import { minimalStandalonePcInput } from '../../test/fixtures/characters'
import { makeTestUser } from '../../test/fixtures/users'
import { useIntegrationDb } from '../../test/setup/integration-db'
import { campaignMemberAssignedDedupeKey } from './notification-dedupe-keys'
import { findNotificationByDedupeKey, markNotificationRead } from './notification.repository'
import { NotificationModel } from './notification.model'
import { publishCampaignMemberAssignedNotification } from './campaign-member-assigned-notification.lib'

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

describe('campaign.member.assigned notification integration', () => {
  it('publishes to owner and co-owner after initial assign applied', async () => {
    const { id: campaignId, owner } = await makeTestCampaign()
    const coOwner = await makeTestUser({ email: 'assigned-co-owner@example.com' })
    const player = await makeTestUser({
      email: 'assigned-player@example.com',
      displayName: 'River Player',
    })

    await seedCampaignMembership({
      campaignId,
      userId: coOwner.id,
      campaignRole: 'co-owner',
    })

    await acceptInviteForPlayer(campaignId, owner.id, player)

    const membership = await findCampaignMembershipLean({
      campaignId,
      userId: player.id,
    })
    expect(membership).toBeTruthy()

    const character = await createPcRecord(minimalStandalonePcInput, player.id)
    const result = await completeCampaignOnboardingForUser({
      campaignId,
      userId: player.id,
      userEmail: player.email,
      source: 'existing',
      characterId: character.id,
    })

    expect(result).toMatchObject({
      outcome: 'applied',
      transition: 'initial',
      characterId: character.id,
    })

    await vi.waitFor(async () => {
      const ownerNotification = await findNotificationByDedupeKey({
        recipientUserId: owner.id,
        dedupeKey: campaignMemberAssignedDedupeKey(String(membership!._id)),
      })
      expect(ownerNotification).toMatchObject({
        type: 'campaign.member.assigned',
        title: 'Character ready',
        action: { kind: 'campaign_detail', campaignId },
        payload: {
          campaignId,
          membershipId: String(membership!._id),
          characterId: character.id,
          memberUserId: player.id,
          memberDisplayName: 'River Player',
          actorUserId: player.id,
          actorDisplayName: 'River Player',
        },
      })

      const coOwnerNotification = await findNotificationByDedupeKey({
        recipientUserId: coOwner.id,
        dedupeKey: campaignMemberAssignedDedupeKey(String(membership!._id)),
      })
      expect(coOwnerNotification).toBeTruthy()

      const playerNotification = await findNotificationByDedupeKey({
        recipientUserId: player.id,
        dedupeKey: campaignMemberAssignedDedupeKey(String(membership!._id)),
      })
      expect(playerNotification).toBeNull()
    })
  })

  it('does not publish for reconnect applied', async () => {
    const owner = await makeTestUser({ email: 'reconnect-notify-owner@example.com' })
    const player = await makeTestUser({ email: 'reconnect-notify-player@example.com' })
    const { id: campaignId } = await makeTestCampaign({ owner })

    await seedCampaignMembership({
      campaignId,
      userId: player.id,
      campaignRole: 'pc',
    })

    const character = await createPcRecord(minimalStandalonePcInput, player.id)
    await updateCampaignMembershipForTests(
      { campaignId, userId: player.id },
      { $set: { controlledCharacterId: character.id } },
    )
    await updateCampaignParticipationForTests(
      { campaignId, characterId: character.id },
      { $set: { leftAt: new Date() } },
    )

    const membership = await findCampaignMembershipLean({
      campaignId,
      userId: player.id,
    })

    const result = await completeCampaignOnboardingForUser({
      campaignId,
      userId: player.id,
      userEmail: player.email,
      source: 'existing',
      characterId: character.id,
    })

    expect(result).toMatchObject({
      outcome: 'applied',
      transition: 'reconnect',
    })

    await vi.waitFor(
      async () => {
        const ownerNotification = await NotificationModel.countDocuments({
          type: 'campaign.member.assigned',
          recipientUserId: owner.id,
        })
        expect(ownerNotification).toBe(0)
      },
      { timeout: 500 },
    )

    const ownerNotification = await findNotificationByDedupeKey({
      recipientUserId: owner.id,
      dedupeKey: campaignMemberAssignedDedupeKey(String(membership!._id)),
    })
    expect(ownerNotification).toBeNull()
  })

  it('does not publish extra notifications for idempotent or already_complete replays', async () => {
    const { id: campaignId, owner } = await makeTestCampaign()
    const player = await makeTestUser({ email: 'no-notify-outcomes@example.com' })
    await acceptInviteForPlayer(campaignId, owner.id, player)

    const character = await createPcRecord(minimalStandalonePcInput, player.id)
    await completeCampaignOnboardingForUser({
      campaignId,
      userId: player.id,
      userEmail: player.email,
      source: 'existing',
      characterId: character.id,
    })

    await vi.waitFor(async () => {
      const count = await NotificationModel.countDocuments({
        type: 'campaign.member.assigned',
        recipientUserId: owner.id,
      })
      expect(count).toBeGreaterThan(0)
    })

    const beforeCount = await NotificationModel.countDocuments({
      type: 'campaign.member.assigned',
      recipientUserId: owner.id,
    })

    const idempotent = await completeCampaignOnboardingForUser({
      campaignId,
      userId: player.id,
      userEmail: player.email,
      source: 'existing',
      characterId: character.id,
    })
    expect(idempotent.outcome).toBe('idempotent')

    const otherCharacter = await createPcRecord(
      { ...minimalStandalonePcInput, name: 'Other PC' },
      player.id,
    )
    const alreadyComplete = await completeCampaignOnboardingForUser({
      campaignId,
      userId: player.id,
      userEmail: player.email,
      source: 'existing',
      characterId: otherCharacter.id,
    })
    expect(alreadyComplete.outcome).toBe('already_complete')

    const afterCount = await NotificationModel.countDocuments({
      type: 'campaign.member.assigned',
      recipientUserId: owner.id,
    })
    expect(afterCount).toBe(beforeCount)
  })

  it('creates at most one assigned notification per membership under concurrent initial completes', async () => {
    const { id: campaignId, owner } = await makeTestCampaign()
    const player = await makeTestUser({ email: 'race-notify@example.com' })
    await acceptInviteForPlayer(campaignId, owner.id, player)

    const membership = await findCampaignMembershipLean({
      campaignId,
      userId: player.id,
    })

    const draftA = {
      ...minimalStandalonePcDraft(),
      identity: { ...minimalStandalonePcDraft().identity, name: 'Race Notify A' },
    }
    const draftB = {
      ...minimalStandalonePcDraft(),
      identity: { ...minimalStandalonePcDraft().identity, name: 'Race Notify B' },
    }

    const [first, second] = await Promise.all([
      completeCampaignOnboardingForUser({
        campaignId,
        userId: player.id,
        userEmail: player.email,
        source: 'new',
        draft: draftA,
      }),
      completeCampaignOnboardingForUser({
        campaignId,
        userId: player.id,
        userEmail: player.email,
        source: 'new',
        draft: draftB,
      }),
    ])

    const outcomes = [first.outcome, second.outcome].sort()
    expect(outcomes).toEqual(['applied', 'lost_race'])

    await vi.waitFor(async () => {
      const assignedCount = await NotificationModel.countDocuments({
        type: 'campaign.member.assigned',
        recipientUserId: owner.id,
        dedupeKey: campaignMemberAssignedDedupeKey(String(membership!._id)),
      })
      expect(assignedCount).toBe(1)
    })
  })

  it('preserves readAt on identical membership dedupe replay', async () => {
    const { id: campaignId, owner } = await makeTestCampaign()
    const player = await makeTestUser({
      email: 'dedupe-read@example.com',
      displayName: 'Sam Reader',
    })

    await publishCampaignMemberAssignedNotification({
      campaignId,
      membershipId: 'membership-dedupe-read',
      characterId: 'character-dedupe',
      memberUserId: player.id,
      actorUserId: player.id,
    })

    const notification = await findNotificationByDedupeKey({
      recipientUserId: owner.id,
      dedupeKey: campaignMemberAssignedDedupeKey('membership-dedupe-read'),
    })
    expect(notification).toBeTruthy()

    await markNotificationRead({
      notificationId: notification!.id,
      recipientUserId: owner.id,
    })

    const readNotification = await findNotificationByDedupeKey({
      recipientUserId: owner.id,
      dedupeKey: campaignMemberAssignedDedupeKey('membership-dedupe-read'),
    })
    expect(readNotification?.readAt).toBeTruthy()

    await publishCampaignMemberAssignedNotification({
      campaignId,
      membershipId: 'membership-dedupe-read',
      characterId: 'character-dedupe',
      memberUserId: player.id,
      actorUserId: player.id,
    })

    const afterReplay = await findNotificationByDedupeKey({
      recipientUserId: owner.id,
      dedupeKey: campaignMemberAssignedDedupeKey('membership-dedupe-read'),
    })
    expect(afterReplay?.readAt).toBe(readNotification?.readAt)
    expect(afterReplay?.seenAt).toBe(readNotification?.seenAt)
  })

  it('does not persist a notification when assignment transaction rolls back', async () => {
    const { id: campaignId, owner } = await makeTestCampaign()
    const player = await makeTestUser({ email: 'rollback-notify@example.com' })
    await acceptInviteForPlayer(campaignId, owner.id, player)

    const character = await createPcRecord(minimalStandalonePcInput, player.id)

    assignControlledPcToCampaignMemberMock.mockRejectedValueOnce(
      new Error('injected assign failure'),
    )

    await expect(
      completeCampaignOnboardingForUser({
        campaignId,
        userId: player.id,
        userEmail: player.email,
        source: 'existing',
        characterId: character.id,
      }),
    ).rejects.toThrow('injected assign failure')

    const assignedCount = await NotificationModel.countDocuments({
      type: 'campaign.member.assigned',
      recipientUserId: owner.id,
    })
    expect(assignedCount).toBe(0)
  })
})
