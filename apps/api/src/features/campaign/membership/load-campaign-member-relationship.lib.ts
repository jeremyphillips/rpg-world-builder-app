import type {
  CampaignMemberControlledCharacterFact,
  CampaignMemberParticipationFact,
  CampaignMemberRelationshipInput,
  CampaignMemberRelationshipResult,
  CampaignRole,
} from '@rpg/contracts'
import {
  resolveCampaignMemberRelationship,
  resolveCampaignOnboardingAccessFromHealth,
  resolveCampaignOverviewMemberOnboardingStateFromHealth,
  resolveCampaignViewerParticipationFromHealth,
  resolveCampaignViewerStateFromHealth,
  resolvePcCharacterIdsFromHealth,
} from '@rpg/contracts'

import { listCharactersForUser } from '../../character'
import { CharacterModel } from '../../character/character.model'
import { CampaignMembershipModel } from '../campaign-membership.model'
import { findCampaignMembershipByCampaignAndUser } from '../participation/create-or-confirm-player-membership'
import {
  findOpenParticipationForCharacter,
  listOpenParticipationsForCampaign,
} from '../participation/campaign-character-participation.repository'

export type LoadedCampaignMemberRelationship = CampaignMemberRelationshipResult & {
  input: CampaignMemberRelationshipInput
  userOwnedOpenParticipationCharacterIds: string[]
  viewerState: ReturnType<typeof resolveCampaignViewerStateFromHealth>
  participationState: ReturnType<typeof resolveCampaignViewerParticipationFromHealth>
  overviewOnboardingState: ReturnType<typeof resolveCampaignOverviewMemberOnboardingStateFromHealth>
}

function normalizeControlledCharacterId(membership: {
  controlledCharacterId?: string | null
  controlledCharacterIds?: string[]
}): string | null {
  if (membership.controlledCharacterId !== undefined) {
    return membership.controlledCharacterId
  }
  const legacy = membership.controlledCharacterIds
  if (!legacy || legacy.length === 0) return null
  return legacy[0] ?? null
}

async function loadControlledCharacterFact(
  controlledCharacterId: string | null,
): Promise<CampaignMemberControlledCharacterFact> {
  if (!controlledCharacterId) {
    return { kind: 'absent' }
  }

  const character = await CharacterModel.findById(controlledCharacterId)
    .select('userId')
    .lean<{ userId?: string | null } | null>()

  if (!character) {
    return { kind: 'present', exists: false, ownerUserId: null }
  }

  return {
    kind: 'present',
    exists: true,
    ownerUserId: character.userId ?? null,
  }
}

async function buildParticipationFactsForCampaign(
  campaignId: string,
  userId: string,
  openParticipations: Awaited<ReturnType<typeof listOpenParticipationsForCampaign>>,
): Promise<CampaignMemberParticipationFact[]> {
  const userCharacters = await listCharactersForUser(userId)
  const ownedCharacterIds = new Set(userCharacters.map((character) => character.id))

  return openParticipations
    .filter((participation) => ownedCharacterIds.has(participation.characterId))
    .map((participation) => ({
      characterId: participation.characterId,
      ownerUserId: userId,
      openParticipationCampaignId: campaignId,
    }))
}

export async function loadCampaignMemberRelationshipInput({
  campaignId,
  userId,
  membershipId,
  role,
  controlledCharacterId,
}: {
  campaignId: string
  userId: string
  membershipId: string
  role: CampaignRole
  controlledCharacterId: string | null
}): Promise<CampaignMemberRelationshipInput> {
  const [controlledCharacter, openParticipations] = await Promise.all([
    loadControlledCharacterFact(controlledCharacterId),
    listOpenParticipationsForCampaign(campaignId),
  ])

  let controlledCharacterOpenParticipationCampaignId: string | null = null
  if (
    controlledCharacterId &&
    controlledCharacter.kind === 'present' &&
    controlledCharacter.exists
  ) {
    const participation = await findOpenParticipationForCharacter(controlledCharacterId)
    controlledCharacterOpenParticipationCampaignId = participation?.campaignId ?? null
  }

  const userOpenParticipationsInCampaign = await buildParticipationFactsForCampaign(
    campaignId,
    userId,
    openParticipations,
  )

  let duplicateControlMembershipId: string | null = null
  if (controlledCharacterId) {
    const duplicate = await CampaignMembershipModel.findOne({
      campaignId,
      _id: { $ne: membershipId },
      $or: [{ controlledCharacterId }, { controlledCharacterIds: controlledCharacterId }],
    })
      .select('_id')
      .lean<{ _id: unknown } | null>()
    duplicateControlMembershipId = duplicate ? String(duplicate._id) : null
  }

  return {
    role,
    userId,
    campaignId,
    membershipId,
    controlledCharacterId,
    controlledCharacter,
    controlledCharacterOpenParticipationCampaignId,
    userOpenParticipationsInCampaign,
    duplicateControlMembershipId,
  }
}

export async function loadCampaignMemberRelationshipForMembership({
  campaignId,
  membershipId,
}: {
  campaignId: string
  membershipId: string
}): Promise<LoadedCampaignMemberRelationship | null> {
  const membership = await CampaignMembershipModel.findOne({ _id: membershipId, campaignId }).lean()
  if (!membership) return null

  const controlledCharacterId = normalizeControlledCharacterId(membership)
  const role = membership.campaignRole as CampaignRole
  const userId = membership.userId

  const input = await loadCampaignMemberRelationshipInput({
    campaignId,
    userId,
    membershipId: String(membership._id),
    role,
    controlledCharacterId,
  })

  const relationship = resolveCampaignMemberRelationship(input)
  const userOwnedOpenParticipationCharacterIds = input.userOpenParticipationsInCampaign
    .filter((participation) => participation.ownerUserId === userId)
    .map((participation) => participation.characterId)

  return {
    ...relationship,
    input,
    userOwnedOpenParticipationCharacterIds,
    viewerState: resolveCampaignViewerStateFromHealth({
      health: relationship.health,
      controlledCharacterId,
      userOwnedOpenParticipationCharacterIds,
    }),
    participationState: resolveCampaignViewerParticipationFromHealth(relationship.health),
    overviewOnboardingState: resolveCampaignOverviewMemberOnboardingStateFromHealth(
      relationship.health,
    ),
  }
}

export async function loadCampaignMemberRelationshipForUser({
  campaignId,
  userId,
}: {
  campaignId: string
  userId: string
}): Promise<LoadedCampaignMemberRelationship | null> {
  const membership = await findCampaignMembershipByCampaignAndUser(campaignId, userId)
  if (!membership) return null

  const membershipId = String(membership._id)
  const controlledCharacterId = normalizeControlledCharacterId(membership)
  const role = membership.campaignRole as CampaignRole

  const input = await loadCampaignMemberRelationshipInput({
    campaignId,
    userId,
    membershipId,
    role,
    controlledCharacterId,
  })

  const relationship = resolveCampaignMemberRelationship(input)
  const userOwnedOpenParticipationCharacterIds = input.userOpenParticipationsInCampaign
    .filter((participation) => participation.ownerUserId === userId)
    .map((participation) => participation.characterId)

  const viewerState = resolveCampaignViewerStateFromHealth({
    health: relationship.health,
    controlledCharacterId,
    userOwnedOpenParticipationCharacterIds,
  })

  return {
    ...relationship,
    input,
    userOwnedOpenParticipationCharacterIds,
    viewerState,
    participationState: resolveCampaignViewerParticipationFromHealth(relationship.health),
    overviewOnboardingState: resolveCampaignOverviewMemberOnboardingStateFromHealth(
      relationship.health,
    ),
  }
}

export function resolveOnboardingAccessForLoadedRelationship(
  role: CampaignRole,
  loaded: LoadedCampaignMemberRelationship,
) {
  return resolveCampaignOnboardingAccessFromHealth({
    role,
    relationship: loaded,
    controlledCharacterId: loaded.input.controlledCharacterId,
    userOwnedOpenParticipationCharacterIds: loaded.userOwnedOpenParticipationCharacterIds,
  })
}

export function pcCharacterIdsForRelationship(
  relationship: CampaignMemberRelationshipResult,
  controlledCharacterId: string | null,
): string[] {
  return [...resolvePcCharacterIdsFromHealth(relationship.health, controlledCharacterId)]
}
