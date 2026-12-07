import { isValidObjectId } from 'mongoose'

import type { CampaignRole } from '@rpg/contracts'
import { CAMPAIGN_MANAGE_ROLES } from '@rpg/contracts'

import { CampaignMembershipModel } from '../campaign-membership.model'

export type CampaignMembershipLeanRecord = {
  _id: unknown
  campaignId: string
  userId: string
  campaignRole: string
  controlledCharacterId?: string | null
  controlledCharacterIds?: string[]
  invitedAt?: Date
  joinedAt?: Date | null
  lastOpenedAt?: Date | null
  sourceInviteId?: string
}

export type CampaignMembershipListRecord = Pick<
  CampaignMembershipLeanRecord,
  | 'campaignId'
  | 'campaignRole'
  | 'controlledCharacterId'
  | 'controlledCharacterIds'
  | 'lastOpenedAt'
>

export type CampaignMembershipOverviewRecord = Pick<
  CampaignMembershipLeanRecord,
  | '_id'
  | 'userId'
  | 'campaignRole'
  | 'controlledCharacterId'
  | 'controlledCharacterIds'
  | 'joinedAt'
>

export type CampaignMembershipControllerRecord = Pick<
  CampaignMembershipLeanRecord,
  '_id' | 'userId' | 'controlledCharacterId' | 'controlledCharacterIds'
>

export async function findCampaignMembershipByCampaignAndUser(campaignId: string, userId: string) {
  return CampaignMembershipModel.findOne({ campaignId, userId }).lean()
}

export async function findCampaignMembershipLeanByCampaignAndUser(
  campaignId: string,
  userId: string,
): Promise<CampaignMembershipLeanRecord | null> {
  if (!isValidObjectId(campaignId)) return null
  return CampaignMembershipModel.findOne({
    campaignId,
    userId,
  }).lean<CampaignMembershipLeanRecord>()
}

export async function campaignMembershipExists(
  campaignId: string,
  userId: string,
): Promise<boolean> {
  if (!isValidObjectId(campaignId)) return false
  const membership = await CampaignMembershipModel.findOne({ campaignId, userId })
    .select('_id')
    .lean()
  return membership !== null
}

export async function listMembershipListRecordsForUser(
  userId: string,
): Promise<CampaignMembershipListRecord[]> {
  return CampaignMembershipModel.find({ userId })
    .select('campaignId campaignRole controlledCharacterId controlledCharacterIds lastOpenedAt')
    .lean<CampaignMembershipListRecord[]>()
}

export async function listMembershipCampaignIdsForUser(userId: string): Promise<string[]> {
  const rows = await CampaignMembershipModel.find({ userId })
    .select('campaignId')
    .lean<{ campaignId: string }[]>()
  return rows.map((row) => row.campaignId)
}

export async function listOverviewMembershipRecordsForCampaign(
  campaignId: string,
): Promise<CampaignMembershipOverviewRecord[]> {
  return CampaignMembershipModel.find({ campaignId })
    .select('_id userId campaignRole controlledCharacterId controlledCharacterIds joinedAt')
    .lean<CampaignMembershipOverviewRecord[]>()
}

export async function listControllerMembershipRecordsForCampaign(
  campaignId: string,
): Promise<CampaignMembershipControllerRecord[]> {
  return CampaignMembershipModel.find({ campaignId })
    .select('_id userId controlledCharacterId controlledCharacterIds')
    .lean<CampaignMembershipControllerRecord[]>()
}

export async function listMembershipsForCampaignIds(
  campaignIds: readonly string[],
): Promise<Pick<CampaignMembershipLeanRecord, 'campaignId' | 'userId' | 'campaignRole'>[]> {
  if (campaignIds.length === 0) return []
  return CampaignMembershipModel.find({ campaignId: { $in: [...campaignIds] } })
    .select('campaignId userId campaignRole')
    .lean<Pick<CampaignMembershipLeanRecord, 'campaignId' | 'userId' | 'campaignRole'>[]>()
}

export async function listManagerUserIdsForCampaign(
  campaignId: string,
  excludeUserId?: string,
): Promise<string[]> {
  const memberships = await CampaignMembershipModel.find({
    campaignId,
    campaignRole: { $in: CAMPAIGN_MANAGE_ROLES },
  })
    .select('userId')
    .lean<{ userId: string }[]>()

  return memberships
    .map((membership) => membership.userId)
    .filter((userId) => userId !== excludeUserId)
}

export async function countPlayerMembersByCampaignIds(
  campaignIds: readonly string[],
): Promise<Map<string, number>> {
  if (campaignIds.length === 0) return new Map()

  const rows = await CampaignMembershipModel.aggregate<{ _id: string; count: number }>([
    { $match: { campaignId: { $in: [...campaignIds] }, campaignRole: 'pc' } },
    { $group: { _id: '$campaignId', count: { $sum: 1 } } },
  ])

  return new Map(rows.map((row) => [row._id, row.count]))
}

export async function touchMembershipLastOpened(
  userId: string,
  campaignId: string,
): Promise<boolean> {
  if (!isValidObjectId(campaignId)) return false

  const result = await CampaignMembershipModel.updateOne(
    { campaignId, userId },
    { $set: { lastOpenedAt: new Date() } },
  )

  return result.matchedCount === 1
}

export async function aggregateCampaignRoleCountsForUsers(userIds: readonly string[]) {
  if (userIds.length === 0) return []

  return CampaignMembershipModel.aggregate<{
    _id: { userId: string; campaignRole: string }
    count: number
  }>([
    { $match: { userId: { $in: [...userIds] } } },
    {
      $group: {
        _id: { userId: '$userId', campaignRole: '$campaignRole' },
        count: { $sum: 1 },
      },
    },
  ])
}

export async function countControlledCharactersForUser(userId: string): Promise<number> {
  const memberships = await CampaignMembershipModel.find({ userId })
    .select('controlledCharacterId controlledCharacterIds')
    .lean<{ controlledCharacterId?: string | null; controlledCharacterIds?: string[] }[]>()

  return memberships.reduce(
    (total, membership) =>
      total +
      (membership.controlledCharacterId ? 1 : membership.controlledCharacterIds?.length ? 1 : 0),
    0,
  )
}

export async function userOwnsCampaigns(userId: string): Promise<boolean> {
  const owned = await CampaignMembershipModel.countDocuments({
    userId,
    campaignRole: 'owner',
  })
  return owned > 0
}

export async function listAdminMembershipRecordsForUser(
  userId: string,
  roleFilter: CampaignRole | 'all',
): Promise<
  Pick<
    CampaignMembershipLeanRecord,
    | 'campaignId'
    | 'campaignRole'
    | 'controlledCharacterId'
    | 'controlledCharacterIds'
    | 'invitedAt'
    | 'joinedAt'
  >[]
> {
  const roleQuery =
    roleFilter === 'all'
      ? {}
      : ({ campaignRole: roleFilter } satisfies { campaignRole: CampaignRole })

  return CampaignMembershipModel.find({ userId, ...roleQuery })
    .select(
      'campaignId campaignRole controlledCharacterId controlledCharacterIds invitedAt joinedAt',
    )
    .lean<
      Pick<
        CampaignMembershipLeanRecord,
        | 'campaignId'
        | 'campaignRole'
        | 'controlledCharacterId'
        | 'controlledCharacterIds'
        | 'invitedAt'
        | 'joinedAt'
      >[]
    >()
}

export async function deleteNonOwnerMembershipsForUser(
  userId: string,
): Promise<{ deletedCount: number }> {
  const result = await CampaignMembershipModel.deleteMany({
    userId,
    campaignRole: { $in: ['co-owner', 'pc', 'observer'] },
  })
  return { deletedCount: result.deletedCount }
}
