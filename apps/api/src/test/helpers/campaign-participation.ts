import { assignControlledPcToCampaignMember } from '../../features/campaign/participation/assign-controlled-pc.service'
import { attachCharacterToCampaign } from '../../features/campaign/participation/campaign-character-participation.repository'
import { CampaignCharacterParticipationModel } from '../../features/campaign/participation/campaign-character-participation.model'
import { CampaignMembershipModel } from '../../features/campaign/campaign-membership.model'
import { runInTransaction } from '../../lib/mongo-transaction'

/** Seeds/tests: create open participation and controlled-character assignment for a PC member. */
export async function assignPcToCampaignMember({
  campaignId,
  membershipId,
  characterId,
}: {
  campaignId: string
  membershipId: string
  characterId: string
}): Promise<void> {
  await runInTransaction(async (session) => {
    await assignControlledPcToCampaignMember({ campaignId, membershipId, characterId, session })
  })
}

/** Seeds/tests: create open participation only (no control assignment). */
export async function seedCharacterParticipation({
  campaignId,
  characterId,
  joinedAt = new Date().toISOString(),
}: {
  campaignId: string
  characterId: string
  joinedAt?: string
}): Promise<void> {
  await attachCharacterToCampaign({ campaignId, characterId, joinedAt })
}

/** Test helper — sets controlled character and ensures participation exists. */
export async function setMembershipControlledPcs({
  campaignId,
  userId,
  controlledCharacterId,
}: {
  campaignId: string
  userId: string
  controlledCharacterId: string
}): Promise<void> {
  const membership = await CampaignMembershipModel.findOne({ campaignId, userId }).lean()
  if (!membership) {
    throw new Error(`Membership not found for ${userId} in ${campaignId}`)
  }

  await runInTransaction(async (session) => {
    await assignControlledPcToCampaignMember({
      campaignId,
      membershipId: String(membership._id),
      characterId: controlledCharacterId,
      session,
    })
  })
}

export async function findCampaignParticipationLean(filter: Record<string, unknown>) {
  return CampaignCharacterParticipationModel.findOne(filter).lean()
}

export async function updateCampaignParticipationForTests(
  filter: Record<string, unknown>,
  update: Record<string, unknown>,
) {
  return CampaignCharacterParticipationModel.updateOne(filter, update)
}
