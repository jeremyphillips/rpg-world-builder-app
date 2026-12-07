import type { CampaignOverviewMemberOnboardingState, CampaignRole } from '@rpg/contracts'
import {
  resolveCampaignMemberRelationship,
  resolveCampaignOverviewMemberOnboardingStateFromHealth,
} from '@rpg/contracts'

import {
  loadCampaignMemberRelationshipInput,
  type LoadedCampaignMemberRelationship,
} from '../membership/load-campaign-member-relationship.lib'

export function resolveMemberOpenParticipatingCharacterIds({
  userId,
  controlledCharacterId,
  openParticipationCharacterIds,
  characterOwnerById,
}: {
  userId: string
  controlledCharacterId: string | null
  openParticipationCharacterIds: string[]
  characterOwnerById: Map<string, string>
}): string[] {
  return openParticipationCharacterIds.filter(
    (characterId) =>
      controlledCharacterId === characterId || characterOwnerById.get(characterId) === userId,
  )
}

export function resolveCampaignMemberOnboardingStateFromLoaded(
  loaded: Pick<LoadedCampaignMemberRelationship, 'health'>,
): CampaignOverviewMemberOnboardingState | undefined {
  return resolveCampaignOverviewMemberOnboardingStateFromHealth(loaded.health)
}

export async function resolveCampaignMemberOnboardingStateForMembership({
  campaignId,
  membershipId,
  userId,
  role,
  controlledCharacterId,
}: {
  campaignId: string
  membershipId: string
  userId: string
  role: CampaignRole
  controlledCharacterId: string | null
}): Promise<CampaignOverviewMemberOnboardingState | undefined> {
  const input = await loadCampaignMemberRelationshipInput({
    campaignId,
    userId,
    membershipId,
    role,
    controlledCharacterId,
  })
  const relationship = resolveCampaignMemberRelationship(input)
  return resolveCampaignOverviewMemberOnboardingStateFromHealth(relationship.health)
}
