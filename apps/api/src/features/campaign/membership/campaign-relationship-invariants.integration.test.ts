import { afterEach, describe, expect, it, vi } from 'vitest'

import * as mongoTransaction from '../../../lib/mongo-transaction'
import {
  acceptCampaignInvite,
  computeInviteExpiresAt,
  createInviteRecord,
  generateInviteToken,
  hashInviteToken,
  revokeCampaignInvite,
} from '../../campaign-invite'
import * as createOrConfirmMembership from '../participation/create-or-confirm-player-membership'
import { CharacterModel, createPcRecord, deleteCharacterForUser } from '../../character'
import { minimalStandalonePcDraft } from '../../../test/fixtures/character-builder-drafts'
import { minimalStandalonePcInput } from '../../../test/fixtures/characters'
import { makeTestCampaign } from '../../../test/fixtures/campaigns'
import { makeTestUser } from '../../../test/fixtures/users'
import { useIntegrationDb } from '../../../test/setup/integration-db'
import { CampaignInviteModel } from '../../campaign-invite/campaign-invite.model'
import { CampaignMembershipModel } from '../campaign-membership.model'
import { CampaignCharacterParticipationModel } from '../participation/campaign-character-participation.model'
import { completeCampaignOnboardingForUser } from '../campaign-onboarding.service'
import * as participationRepository from '../participation/campaign-character-participation.repository'
import { removeIncompleteCampaignMember } from '../remove-incomplete-campaign-member.service'
import {
  loadCampaignMemberRelationshipForUser,
  pcCharacterIdsForRelationship,
} from './load-campaign-member-relationship.lib'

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

describe('campaign relationship mongo invariants', () => {
  it('grants pcCharacterIds only for ready memberships', async () => {
    const { id: campaignId, owner } = await makeTestCampaign()
    const player = await makeTestUser({ email: 'pc-cap-ready@example.com' })
    await acceptInviteForPlayer(campaignId, owner.id, player)

    const character = await createPcRecord(minimalStandalonePcInput, player.id)
    await completeCampaignOnboardingForUser({
      campaignId,
      userId: player.id,
      userEmail: player.email,
      source: 'existing',
      characterId: character.id,
    })

    const loaded = await loadCampaignMemberRelationshipForUser({ campaignId, userId: player.id })
    expect(loaded?.health).toBe('ready')
    const membership = await CampaignMembershipModel.findOne({
      campaignId,
      userId: player.id,
    }).lean()
    expect(
      pcCharacterIdsForRelationship(loaded!, membership?.controlledCharacterId ?? null),
    ).toEqual([character.id])
  })

  it('returns empty pcCharacterIds for non-ready health even when a control id is stored', async () => {
    const { id: campaignId } = await makeTestCampaign()
    const player = await makeTestUser({ email: 'pc-cap-repair@example.com' })
    const character = await createPcRecord(minimalStandalonePcInput, player.id)

    await CampaignMembershipModel.create({
      campaignId,
      userId: player.id,
      campaignRole: 'pc',
      controlledCharacterId: character.id,
      invitedAt: new Date(),
      joinedAt: new Date(),
    })

    const loaded = await loadCampaignMemberRelationshipForUser({ campaignId, userId: player.id })
    expect(loaded?.health).toBe('repair.control_without_participation')
    expect(pcCharacterIdsForRelationship(loaded!, character.id)).toEqual([])
  })

  it('applies one concurrent initial new-character completion and loses the race for the other', async () => {
    const { id: campaignId, owner } = await makeTestCampaign()
    const player = await makeTestUser({ email: 'race-initial-new@example.com' })
    await acceptInviteForPlayer(campaignId, owner.id, player)

    const draftA = {
      ...minimalStandalonePcDraft(),
      identity: { ...minimalStandalonePcDraft().identity, name: 'Race A' },
    }
    const draftB = {
      ...minimalStandalonePcDraft(),
      identity: { ...minimalStandalonePcDraft().identity, name: 'Race B' },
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

    const membership = await CampaignMembershipModel.findOne({
      campaignId,
      userId: player.id,
    }).lean()
    const winnerId = membership?.controlledCharacterId
    expect(winnerId).toBeTruthy()

    const participationCount = await CampaignCharacterParticipationModel.countDocuments({
      campaignId,
      characterId: winnerId,
      leftAt: { $exists: false },
    })
    expect(participationCount).toBe(1)

    const characterCount = await CharacterModel.countDocuments({ userId: player.id })
    expect(characterCount).toBe(1)
  })

  it('leaves the loser unchanged when remove races initial assignment', async () => {
    const { id: campaignId, owner } = await makeTestCampaign()
    const player = await makeTestUser({ email: 'race-remove-assign@example.com' })
    await acceptInviteForPlayer(campaignId, owner.id, player)

    const membership = await CampaignMembershipModel.findOne({
      campaignId,
      userId: player.id,
    }).lean()
    const character = await createPcRecord(minimalStandalonePcInput, player.id)

    const [removeResult, assignResult] = await Promise.allSettled([
      removeIncompleteCampaignMember({
        campaignId,
        membershipId: String(membership!._id),
        removedByUserId: owner.id,
      }),
      completeCampaignOnboardingForUser({
        campaignId,
        userId: player.id,
        userEmail: player.email,
        source: 'existing',
        characterId: character.id,
      }),
    ])
    const assignValue =
      assignResult.status === 'fulfilled'
        ? assignResult.value
        : { outcome: 'conflict' as const, campaignId }

    const membershipAfter = await CampaignMembershipModel.findOne({
      campaignId,
      userId: player.id,
    }).lean()
    const participationAfter = await CampaignCharacterParticipationModel.findOne({
      campaignId,
      characterId: character.id,
    }).lean()

    if (removeResult.status === 'fulfilled' && membershipAfter === null) {
      expect(assignValue.outcome).not.toBe('applied')
      expect(participationAfter).toBeNull()
      expect(membership?.controlledCharacterId ?? null).toBeNull()
      return
    }

    if (assignValue.outcome === 'applied') {
      expect(membershipAfter?.controlledCharacterId).toBe(character.id)
      expect(participationAfter).not.toBeNull()
      return
    }

    expect(membershipAfter?.controlledCharacterId ?? null).toBeNull()
    expect(participationAfter).toBeNull()
  })

  it('commits only one winner when delete races assignment on the same character', async () => {
    const { id: campaignId, owner } = await makeTestCampaign()
    const player = await makeTestUser({ email: 'race-delete-assign@example.com' })
    await acceptInviteForPlayer(campaignId, owner.id, player)

    const character = await createPcRecord(minimalStandalonePcInput, player.id)

    const [deleteResult, assignResult] = await Promise.allSettled([
      deleteCharacterForUser(character.id, player.id),
      completeCampaignOnboardingForUser({
        campaignId,
        userId: player.id,
        userEmail: player.email,
        source: 'existing',
        characterId: character.id,
      }),
    ])
    const deleteValue =
      deleteResult.status === 'fulfilled' ? deleteResult.value : { status: 'blocked' as const }
    const assignValue =
      assignResult.status === 'fulfilled'
        ? assignResult.value
        : { outcome: 'conflict' as const, campaignId }

    const characterDoc = await CharacterModel.findById(character.id).lean()
    const membership = await CampaignMembershipModel.findOne({
      campaignId,
      userId: player.id,
    }).lean()
    const participation = await CampaignCharacterParticipationModel.findOne({
      campaignId,
      characterId: character.id,
    }).lean()

    if (deleteValue.status === 'deleted') {
      expect(characterDoc).toBeNull()
      expect(membership?.controlledCharacterId ?? null).toBeNull()
      expect(participation).toBeNull()
      expect(assignValue.outcome).not.toBe('applied')
      return
    }

    expect(assignValue.outcome).toBe('applied')
    expect(characterDoc).not.toBeNull()
    expect(membership?.controlledCharacterId).toBe(character.id)
    expect(participation).not.toBeNull()
  })

  it('allows only accept or revoke to win for a pending invite', async () => {
    const { id: campaignId, owner } = await makeTestCampaign()
    const player = await makeTestUser({ email: 'race-accept-revoke@example.com' })
    const rawToken = generateInviteToken()

    const invite = await createInviteRecord({
      campaignId,
      email: player.email,
      normalizedEmail: player.email,
      tokenHash: hashInviteToken(rawToken),
      expiresAt: computeInviteExpiresAt(),
      invitedByUserId: owner.id,
    })

    await Promise.allSettled([
      acceptCampaignInvite({
        rawToken,
        userId: player.id,
        userEmail: player.email,
      }),
      revokeCampaignInvite({
        campaignId,
        inviteId: invite.id,
        revokedByUserId: owner.id,
      }),
    ])

    const refreshed = await CampaignInviteModel.findById(invite.id).lean()
    expect(refreshed?.status).toMatch(/^(accepted|revoked)$/)

    const membershipCount = await CampaignMembershipModel.countDocuments({
      campaignId,
      userId: player.id,
    })

    if (refreshed?.status === 'accepted') {
      expect(membershipCount).toBe(1)
    } else {
      expect(membershipCount).toBe(0)
    }
  })

  it('rolls back accept writes when a later step in the transaction fails', async () => {
    const { id: campaignId, owner } = await makeTestCampaign()
    const player = await makeTestUser({ email: 'accept-tx-rollback@example.com' })
    const rawToken = generateInviteToken()

    await createInviteRecord({
      campaignId,
      email: player.email,
      normalizedEmail: player.email,
      tokenHash: hashInviteToken(rawToken),
      expiresAt: computeInviteExpiresAt(),
      invitedByUserId: owner.id,
    })

    vi.spyOn(createOrConfirmMembership, 'createOrConfirmPlayerMembership').mockRejectedValueOnce(
      new Error('membership write failed'),
    )

    await expect(
      acceptCampaignInvite({
        rawToken,
        userId: player.id,
        userEmail: player.email,
      }),
    ).rejects.toThrow('membership write failed')

    const invite = await CampaignInviteModel.findOne({
      campaignId,
      normalizedEmail: player.email,
    }).lean()
    expect(invite?.status).toBe('pending')
    expect(await CampaignMembershipModel.countDocuments({ campaignId, userId: player.id })).toBe(0)
  })

  it('rolls back removal writes when membership delete fails inside the transaction', async () => {
    const { id: campaignId, owner } = await makeTestCampaign()
    const player = await makeTestUser({ email: 'removal-tx-rollback@example.com' })
    await acceptInviteForPlayer(campaignId, owner.id, player)

    const membership = await CampaignMembershipModel.findOne({
      campaignId,
      userId: player.id,
    }).lean()
    const inviteBefore = await CampaignInviteModel.findOne({
      campaignId,
      normalizedEmail: player.email,
    }).lean()

    vi.spyOn(CampaignMembershipModel, 'deleteOne').mockImplementationOnce(
      () =>
        ({
          session: () => Promise.reject(new Error('membership delete failed')),
        }) as unknown as ReturnType<typeof CampaignMembershipModel.deleteOne>,
    )

    await expect(
      removeIncompleteCampaignMember({
        campaignId,
        membershipId: String(membership!._id),
        removedByUserId: owner.id,
      }),
    ).rejects.toThrow('membership delete failed')

    expect(await CampaignMembershipModel.countDocuments({ campaignId, userId: player.id })).toBe(1)
    const inviteAfter = await CampaignInviteModel.findOne({
      campaignId,
      normalizedEmail: player.email,
    }).lean()
    expect(inviteAfter?.status).toBe(inviteBefore?.status)
    expect(inviteAfter?.status).toBe('accepted')
  })

  it('rolls back character-delete cascade when a later write inside the transaction fails', async () => {
    const { id: campaignId, owner } = await makeTestCampaign()
    const player = await makeTestUser({ email: 'delete-cascade-tx-rollback@example.com' })
    await acceptInviteForPlayer(campaignId, owner.id, player)

    const character = await createPcRecord(minimalStandalonePcInput, player.id)
    await completeCampaignOnboardingForUser({
      campaignId,
      userId: player.id,
      userEmail: player.email,
      source: 'existing',
      characterId: character.id,
    })

    vi.spyOn(participationRepository, 'deleteAllParticipationsForCharacter').mockRejectedValueOnce(
      new Error('participation delete failed'),
    )

    await expect(deleteCharacterForUser(character.id, player.id)).rejects.toThrow(
      'participation delete failed',
    )

    expect(await CharacterModel.findById(character.id).lean()).not.toBeNull()

    const membershipAfter = await CampaignMembershipModel.findOne({
      campaignId,
      userId: player.id,
    }).lean()
    expect(membershipAfter?.controlledCharacterId).toBe(character.id)

    const participationAfter = await CampaignCharacterParticipationModel.findOne({
      campaignId,
      characterId: character.id,
      leftAt: { $exists: false },
    }).lean()
    expect(participationAfter).not.toBeNull()
  })

  it('returns transactions_unavailable for removal without changing membership or invites', async () => {
    const { id: campaignId, owner } = await makeTestCampaign()
    const player = await makeTestUser({ email: 'race-removal-tx-off@example.com' })
    await acceptInviteForPlayer(campaignId, owner.id, player)

    const membership = await CampaignMembershipModel.findOne({
      campaignId,
      userId: player.id,
    }).lean()
    const membershipCountBefore = await CampaignMembershipModel.countDocuments({
      campaignId,
      userId: player.id,
    })
    const acceptedInviteCountBefore = await CampaignInviteModel.countDocuments({
      campaignId,
      acceptedByUserId: player.id,
      status: 'accepted',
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
    expect(
      await CampaignInviteModel.countDocuments({
        campaignId,
        acceptedByUserId: player.id,
        status: 'accepted',
      }),
    ).toBe(acceptedInviteCountBefore)
  })
})
