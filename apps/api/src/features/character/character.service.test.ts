import { describe, expect, it, vi } from 'vitest'

import * as mongoTransaction from '../../lib/mongo-transaction'
import { runInTransaction } from '../../lib/mongo-transaction'
import { makeTestCampaign } from '../../test/fixtures/campaigns'
import { minimalStandalonePcInput } from '../../test/fixtures/characters'
import { makeTestUser } from '../../test/fixtures/users'
import { useIntegrationDb } from '../../test/setup/integration-db'
import { assignControlledPcToCampaignMember } from '../campaign/participation/assign-controlled-pc.service'
import { CampaignCharacterParticipationModel } from '../campaign/participation/campaign-character-participation.model'
import { createOrConfirmPlayerMembership } from '../campaign/participation/create-or-confirm-player-membership'
import { CampaignMembershipModel } from '../campaign/campaign-membership.model'
import { CharacterModel } from './character.model'
import { createPcRecord } from './character.repository'
import { deleteCharacterForUser } from './character.service'

useIntegrationDb()

describe('deleteCharacterForUser', () => {
  it('clears matching control and participation without touching other memberships', async () => {
    const owner = await makeTestUser({ email: 'delete-cascade-owner@example.com' })
    const { id: campaignA } = await makeTestCampaign({ owner })
    const { id: campaignB } = await makeTestCampaign({ owner, name: 'Campaign B' })
    const player = await makeTestUser({ email: 'delete-cascade-player@example.com' })

    const toDelete = await createPcRecord(minimalStandalonePcInput, player.id)
    const kept = await createPcRecord({ ...minimalStandalonePcInput, name: 'Kept Pc' }, player.id)

    const membershipA = await createOrConfirmPlayerMembership({
      campaignId: campaignA,
      userId: player.id,
      joinedAt: new Date(),
      sourceInviteId: 'delete-cascade-membership-a',
    })
    const membershipB = await createOrConfirmPlayerMembership({
      campaignId: campaignB,
      userId: player.id,
      joinedAt: new Date(),
      sourceInviteId: 'delete-cascade-membership-b',
    })

    await runInTransaction(async (session) => {
      await assignControlledPcToCampaignMember({
        campaignId: campaignA,
        membershipId: membershipA.id,
        characterId: toDelete.id,
        session,
      })
    })
    await runInTransaction(async (session) => {
      await assignControlledPcToCampaignMember({
        campaignId: campaignB,
        membershipId: membershipB.id,
        characterId: kept.id,
        session,
      })
    })

    const result = await deleteCharacterForUser(toDelete.id, player.id)
    expect(result).toEqual({ status: 'deleted' })

    expect(await CharacterModel.findById(toDelete.id).lean()).toBeNull()
    expect(await CharacterModel.findById(kept.id).lean()).not.toBeNull()

    const membershipAAfter = await CampaignMembershipModel.findById(membershipA.id).lean()
    expect(membershipAAfter?.controlledCharacterId ?? null).toBeNull()

    const membershipBAfter = await CampaignMembershipModel.findById(membershipB.id).lean()
    expect(membershipBAfter?.controlledCharacterId).toBe(kept.id)

    const deletedParticipation = await CampaignCharacterParticipationModel.findOne({
      campaignId: campaignA,
      characterId: toDelete.id,
    }).lean()
    expect(deletedParticipation).toBeNull()

    const keptParticipation = await CampaignCharacterParticipationModel.findOne({
      campaignId: campaignB,
      characterId: kept.id,
    }).lean()
    expect(keptParticipation).not.toBeNull()
  })

  it('rejects delete when transactions are unavailable', async () => {
    vi.spyOn(mongoTransaction, 'areMongoTransactionsEnabled').mockReturnValue(false)

    const player = await makeTestUser({ email: 'tx-disabled-delete-pc@example.com' })
    const character = await createPcRecord(minimalStandalonePcInput, player.id)

    const characterCountBefore = await CharacterModel.countDocuments({
      userId: player.id,
      characterType: 'pc',
    })

    await expect(deleteCharacterForUser(character.id, player.id)).rejects.toMatchObject({
      status: 503,
      code: 'transactions_unavailable',
    })

    expect(await CharacterModel.countDocuments({ userId: player.id, characterType: 'pc' })).toBe(
      characterCountBefore,
    )
  })
})
