import type {
  CampaignMemberHealthArm,
  CampaignRole,
  CampaignViewerParticipationState,
  CampaignViewerState,
} from '@rpg/contracts'
import { filterViewerOpenParticipatingCharacterIds } from '@rpg/contracts'

import { listCharactersForUser } from '../character'
import {
  loadCampaignMemberRelationshipForUser,
  pcCharacterIdsForRelationship,
} from './membership/load-campaign-member-relationship.lib'
import { listOpenParticipationsForCampaign } from './participation/campaign-character-participation.repository'

export type CampaignViewerParticipationContext = {
  membershipId: string
  role: CampaignRole
  controlledCharacterId: string | null
  health: CampaignMemberHealthArm
  participationState: CampaignViewerParticipationState
  viewerState: CampaignViewerState
  activeCharacterIds: string[]
  pcCharacterIds: string[]
}

export async function loadCampaignViewerParticipationContext({
  campaignId,
  userId,
}: {
  campaignId: string
  userId: string
}): Promise<CampaignViewerParticipationContext | null> {
  const loaded = await loadCampaignMemberRelationshipForUser({ campaignId, userId })
  if (!loaded) return null

  const pcCharacterIds = pcCharacterIdsForRelationship(loaded, loaded.input.controlledCharacterId)

  return {
    membershipId: loaded.input.membershipId,
    role: loaded.input.role,
    controlledCharacterId: loaded.input.controlledCharacterId,
    health: loaded.health,
    participationState: loaded.participationState,
    viewerState: loaded.viewerState.viewerState,
    activeCharacterIds: [...pcCharacterIds],
    pcCharacterIds,
  }
}

/** Viewer-scoped open participation ids for list projections (navigation only). */
export async function listViewerOpenParticipatingCharacterIds({
  campaignId,
  userId,
  controlledCharacterId,
}: {
  campaignId: string
  userId: string
  controlledCharacterId: string | null
}): Promise<string[]> {
  const [openParticipations, userCharacters] = await Promise.all([
    listOpenParticipationsForCampaign(campaignId),
    listCharactersForUser(userId),
  ])

  return filterViewerOpenParticipatingCharacterIds({
    controlledCharacterId,
    openParticipatingCharacterIds: openParticipations.map(
      (participation) => participation.characterId,
    ),
    userCharacterIds: userCharacters.map((character) => character.id),
  })
}
