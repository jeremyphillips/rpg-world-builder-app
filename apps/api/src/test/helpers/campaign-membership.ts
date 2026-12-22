import type { CampaignRole } from '@rpg/contracts'
import type { Express } from 'express'
import type { Agent } from 'supertest'

import { CampaignMembershipModel } from '../../features/campaign/campaign-membership.model'
import { registerAndLoginTestUser } from '../auth-agent'

export async function registerCampaignMember(
  app: Express,
  {
    campaignId,
    email,
    campaignRole,
    controlledCharacterId = null,
    displayName = 'Campaign Member',
    password = 'supersecret',
  }: {
    campaignId: string
    email: string
    campaignRole: 'pc' | 'observer'
    controlledCharacterId?: string | null
    displayName?: string
    password?: string
  },
): Promise<{ agent: Agent; csrfToken: string; userId: string }> {
  const { agent, csrfToken, userId } = await registerAndLoginTestUser(app, {
    email,
    password,
    displayName,
  })

  await CampaignMembershipModel.create({
    campaignId,
    userId,
    campaignRole,
    controlledCharacterId,
    invitedAt: new Date(),
    joinedAt: new Date(),
  })

  return { agent, csrfToken, userId }
}

/** Integration tests: insert a membership row without registering a user via HTTP. */
export async function seedCampaignMembership({
  campaignId,
  userId,
  campaignRole,
  controlledCharacterId = null,
  invitedAt = new Date(),
  joinedAt = new Date(),
}: {
  campaignId: string
  userId: string
  campaignRole: CampaignRole
  controlledCharacterId?: string | null
  invitedAt?: Date
  joinedAt?: Date | null
}) {
  return CampaignMembershipModel.create({
    campaignId,
    userId,
    campaignRole,
    controlledCharacterId,
    invitedAt,
    joinedAt,
  })
}

export async function findCampaignMembershipLean(filter: { campaignId: string; userId: string }) {
  return CampaignMembershipModel.findOne(filter).lean()
}

export async function findCampaignMembershipLeanById(membershipId: string) {
  return CampaignMembershipModel.findById(membershipId).lean()
}

export async function countCampaignMembershipDocuments(
  filter: Record<string, unknown>,
): Promise<number> {
  return CampaignMembershipModel.countDocuments(filter)
}

export async function updateCampaignMembershipForTests(
  filter: Record<string, unknown>,
  update: Record<string, unknown>,
) {
  return CampaignMembershipModel.updateOne(filter, update)
}
