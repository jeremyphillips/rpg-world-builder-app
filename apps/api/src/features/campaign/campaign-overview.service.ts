import type {
  CampaignOverviewMemberListItem,
  CampaignPartyPcListItem,
  CampaignRole,
} from '@rpg/contracts'
import { CAMPAIGN_ROLES } from '@rpg/contracts'

import { findPcsByIds } from '../character'
import { buildCharacterCardSummaryDto } from '../character'
import { resolveCampaignEmblemImageUrl } from './lib/resolve-campaign-emblem-image-url.lib'
import { buildCampaignContentEligibilityIndex } from '../campaign-invite'
import { findUsersByIds } from '../user'
import { HttpError } from '../../lib/http-error'
import { CampaignMembershipModel } from './campaign-membership.model'
import { findCampaignById } from './find-campaign-by-id'
import { listOpenParticipationsForCampaign } from './participation/campaign-character-participation.repository'
import { resolveCampaignMemberOnboardingStateForMembership } from './participation/resolve-member-open-participating-character-ids.lib'

const ROLE_SORT_ORDER = new Map<CampaignRole, number>(
  CAMPAIGN_ROLES.map((role, index) => [role, index]),
)

type MembershipRecord = {
  _id: unknown
  userId: string
  campaignRole: string
  controlledCharacterId?: string | null
  controlledCharacterIds?: string[]
  joinedAt?: Date
}

function readControlledCharacterId(membership: MembershipRecord): string | null {
  if (membership.controlledCharacterId !== undefined) {
    return membership.controlledCharacterId
  }
  const legacy = membership.controlledCharacterIds
  if (!legacy || legacy.length === 0) return null
  return legacy[0] ?? null
}

function sortMembers(
  left: CampaignOverviewMemberListItem,
  right: CampaignOverviewMemberListItem,
): number {
  const roleDelta =
    (ROLE_SORT_ORDER.get(left.role) ?? Number.MAX_SAFE_INTEGER) -
    (ROLE_SORT_ORDER.get(right.role) ?? Number.MAX_SAFE_INTEGER)
  if (roleDelta !== 0) return roleDelta
  return left.displayName.localeCompare(right.displayName)
}

export async function listCampaignMembersForOverview(
  campaignId: string,
  options?: { excludeUserId?: string },
): Promise<CampaignOverviewMemberListItem[]> {
  const memberships = await CampaignMembershipModel.find({ campaignId })
    .select('userId campaignRole controlledCharacterId controlledCharacterIds joinedAt')
    .lean<MembershipRecord[]>()

  if (memberships.length === 0) return []

  const visibleMemberships = options?.excludeUserId
    ? memberships.filter((membership) => membership.userId !== options.excludeUserId)
    : memberships

  if (visibleMemberships.length === 0) return []

  const users = await findUsersByIds(visibleMemberships.map((membership) => membership.userId))
  const userById = new Map(users.map((user) => [user.id, user]))

  const members = await Promise.all(
    visibleMemberships.map(async (membership) => {
      const role = membership.campaignRole as CampaignRole
      const controlledCharacterId = readControlledCharacterId(membership)
      const onboardingState = await resolveCampaignMemberOnboardingStateForMembership({
        campaignId,
        membershipId: String(membership._id),
        userId: membership.userId,
        role,
        controlledCharacterId,
      })

      const user = userById.get(membership.userId)
      return {
        id: String(membership._id),
        displayName: user?.displayName ?? 'Unknown member',
        ...(user?.avatarKey ? { avatarKey: user.avatarKey } : {}),
        role,
        onboardingState,
        ...(onboardingState === 'onboarding_incomplete' && membership.joinedAt
          ? { inviteAcceptedAt: membership.joinedAt.toISOString() }
          : {}),
      }
    }),
  )

  return members.sort(sortMembers)
}

export async function listCampaignPartyForOverview(
  campaignId: string,
): Promise<CampaignPartyPcListItem[]> {
  const campaign = await findCampaignById(campaignId)
  if (!campaign) {
    throw new HttpError(404, 'not_found', 'Campaign not found.')
  }

  const [participations, memberships, contentIndex] = await Promise.all([
    listOpenParticipationsForCampaign(campaignId),
    CampaignMembershipModel.find({ campaignId })
      .select('userId controlledCharacterId controlledCharacterIds')
      .lean<MembershipRecord[]>(),
    buildCampaignContentEligibilityIndex(campaignId),
  ])

  if (participations.length === 0) return []

  const controllerByCharacterId = new Map<string, { membershipId: string; userId: string }>()
  for (const membership of memberships) {
    const controlledCharacterId = readControlledCharacterId(membership)
    if (!controlledCharacterId) continue
    controllerByCharacterId.set(controlledCharacterId, {
      membershipId: String(membership._id),
      userId: membership.userId,
    })
  }

  const pcIds = participations.map((participation) => participation.characterId)
  const pcs = await findPcsByIds(pcIds)
  const pcById = new Map(pcs.map((pc) => [pc.id, pc]))
  const users = await findUsersByIds([
    ...new Set([...controllerByCharacterId.values()].map((entry) => entry.userId)),
  ])
  const userById = new Map(users.map((user) => [user.id, user]))

  const party: CampaignPartyPcListItem[] = []

  for (const participation of participations) {
    if (participation.roster.status === 'retired') continue

    const character = pcById.get(participation.characterId)
    if (!character) continue

    const controller = controllerByCharacterId.get(participation.characterId)
    const campaignEmblemUrl = resolveCampaignEmblemImageUrl(campaign.identity.media)

    party.push({
      character: {
        ...buildCharacterCardSummaryDto({ character, contentIndex }),
        campaign: {
          id: campaignId,
          name: campaign.identity.name,
          ...(campaignEmblemUrl ? { emblemUrl: campaignEmblemUrl } : {}),
        },
      },
      member: controller
        ? (() => {
            const user = userById.get(controller.userId)
            return {
              id: controller.membershipId,
              displayName: user?.displayName ?? 'Unknown member',
              ...(user?.avatarKey ? { avatarKey: user.avatarKey } : {}),
            }
          })()
        : null,
      roster: participation.roster,
    })
  }

  return party
}
