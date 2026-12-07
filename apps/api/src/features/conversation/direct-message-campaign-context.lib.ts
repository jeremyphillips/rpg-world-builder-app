import type { CampaignRole } from '@rpg/contracts'
import { isValidObjectId } from 'mongoose'

import { CampaignModel } from '../campaign'
import { CampaignMembershipModel } from '../campaign'
import { loadCampaignMemberRelationshipForUser } from '../campaign/membership/load-campaign-member-relationship.lib'
import {
  isEligibleDirectMessagePeerInSharedCampaign,
  type DirectMessageMembershipContext,
} from './direct-message-peer-eligibility.lib'

export type DirectMessageCampaignBundle = {
  campaignId: string
  campaignName: string
  viewerContext: DirectMessageMembershipContext
  membershipContextsByUserId: Map<string, DirectMessageMembershipContext>
}

async function loadDirectMessageMembershipContext(
  campaignId: string,
  membership: { userId: string; campaignRole: string },
): Promise<DirectMessageMembershipContext> {
  const role = membership.campaignRole as CampaignRole
  const loaded = await loadCampaignMemberRelationshipForUser({
    campaignId,
    userId: membership.userId,
  })

  return {
    userId: membership.userId,
    role,
    participationState: loaded?.participationState ?? 'invalid',
  }
}

export async function loadDirectMessageCampaignBundles(
  viewerUserId: string,
): Promise<DirectMessageCampaignBundle[]> {
  const viewerMemberships = await CampaignMembershipModel.find({ userId: viewerUserId })
    .select('campaignId')
    .lean<{ campaignId: string }[]>()

  const campaignIds = viewerMemberships
    .map((membership) => membership.campaignId)
    .filter((campaignId) => isValidObjectId(campaignId))

  if (campaignIds.length === 0) return []

  const [campaignDocs, memberships] = await Promise.all([
    CampaignModel.find({ _id: { $in: campaignIds } })
      .select('identity.name')
      .lean<{ _id: unknown; identity: { name: string } }[]>(),
    CampaignMembershipModel.find({ campaignId: { $in: campaignIds } })
      .select('campaignId userId campaignRole')
      .lean<{ campaignId: string; userId: string; campaignRole: string }[]>(),
  ])

  const campaignNameById = new Map(campaignDocs.map((doc) => [String(doc._id), doc.identity.name]))
  const membershipsByCampaignId = new Map<
    string,
    { campaignId: string; userId: string; campaignRole: string }[]
  >()

  for (const membership of memberships) {
    const list = membershipsByCampaignId.get(membership.campaignId) ?? []
    list.push(membership)
    membershipsByCampaignId.set(membership.campaignId, list)
  }

  const bundles: DirectMessageCampaignBundle[] = []

  for (const campaignId of campaignIds) {
    const campaignMemberships = membershipsByCampaignId.get(campaignId) ?? []
    const viewerMembership = campaignMemberships.find(
      (membership) => membership.userId === viewerUserId,
    )
    if (!viewerMembership) continue

    const contexts = await Promise.all(
      campaignMemberships.map((membership) =>
        loadDirectMessageMembershipContext(campaignId, membership),
      ),
    )

    const membershipContextsByUserId = new Map<string, DirectMessageMembershipContext>()
    for (const context of contexts) {
      membershipContextsByUserId.set(context.userId, context)
    }

    const viewerContext = membershipContextsByUserId.get(viewerUserId)!
    bundles.push({
      campaignId,
      campaignName: campaignNameById.get(campaignId) ?? 'Unknown campaign',
      viewerContext,
      membershipContextsByUserId,
    })
  }

  return bundles
}

export function isEligibleDirectMessagePeerInCampaignBundle(
  bundle: DirectMessageCampaignBundle,
  peerUserId: string,
): boolean {
  const peerContext = bundle.membershipContextsByUserId.get(peerUserId)
  if (!peerContext) return false
  return isEligibleDirectMessagePeerInSharedCampaign(bundle.viewerContext, peerContext)
}
