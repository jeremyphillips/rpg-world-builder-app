import { z } from 'zod'

import type { CampaignRole } from '../../../shared/roles'

// ---------------------------------------------------------------------------
// Campaign member relationship health — first-match matrix (top to bottom).
// ---------------------------------------------------------------------------

export const CAMPAIGN_MEMBER_INTEGRITY_HEALTH_ARMS = [
  'integrity.duplicate_control',
  'integrity.missing_character',
  'integrity.unowned_character',
  'integrity.cross_campaign',
  'integrity.multiple_participations',
  'integrity.disjoint',
  'integrity.control_on_non_pc',
] as const

export const CAMPAIGN_MEMBER_REPAIR_HEALTH_ARMS = [
  'repair.participation_without_control',
  'repair.control_without_participation',
] as const

export const CAMPAIGN_MEMBER_OPERATIONAL_HEALTH_ARMS = [
  'awaiting_assignment',
  'ready',
  'manager',
  'observer',
] as const

export const CAMPAIGN_MEMBER_HEALTH_ARMS = [
  ...CAMPAIGN_MEMBER_INTEGRITY_HEALTH_ARMS,
  ...CAMPAIGN_MEMBER_REPAIR_HEALTH_ARMS,
  ...CAMPAIGN_MEMBER_OPERATIONAL_HEALTH_ARMS,
] as const

export const campaignMemberHealthArmSchema = z.enum(CAMPAIGN_MEMBER_HEALTH_ARMS)

export type CampaignMemberHealthArm = z.infer<typeof campaignMemberHealthArmSchema>

export type CampaignMemberControlledCharacterFact =
  | { kind: 'absent' }
  | { kind: 'present'; exists: boolean; ownerUserId: string | null }

export type CampaignMemberParticipationFact = {
  characterId: string
  ownerUserId: string
  openParticipationCampaignId: string | null
}

export type CampaignMemberRelationshipInput = {
  role: CampaignRole
  userId: string
  campaignId: string
  membershipId: string
  controlledCharacterId: string | null
  controlledCharacter: CampaignMemberControlledCharacterFact
  /** Open participation for the controlled character id, when set and character exists. */
  controlledCharacterOpenParticipationCampaignId: string | null
  userOpenParticipationsInCampaign: readonly CampaignMemberParticipationFact[]
  /** Another membership in this campaign that already stores the same control id. */
  duplicateControlMembershipId: string | null
}

export type CampaignMemberRelationshipResult = {
  health: CampaignMemberHealthArm
  pcCharacterIds: readonly string[]
}

function ownedParticipationsInCampaign(
  input: CampaignMemberRelationshipInput,
): CampaignMemberParticipationFact[] {
  return input.userOpenParticipationsInCampaign.filter(
    (participation) => participation.ownerUserId === input.userId,
  )
}

/** PC capabilities: granted ids when health is `ready`. */
export function resolvePcCharacterIdsFromHealth(
  health: CampaignMemberHealthArm,
  controlledCharacterId: string | null,
  readyPcCharacterIds?: readonly string[],
): readonly string[] {
  if (health !== 'ready' || !controlledCharacterId) {
    return []
  }
  if (readyPcCharacterIds && readyPcCharacterIds.length > 0) {
    return [...readyPcCharacterIds]
  }
  return [controlledCharacterId]
}

/**
 * Classifies membership control and participation facts. Evaluate the plan
 * matrix top to bottom; the first matching arm wins.
 */
export function resolveCampaignMemberRelationship(
  input: CampaignMemberRelationshipInput,
): CampaignMemberRelationshipResult {
  const { role, userId, campaignId, controlledCharacterId } = input
  const ownedInCampaign = ownedParticipationsInCampaign(input)

  if (controlledCharacterId && input.duplicateControlMembershipId) {
    return finish('integrity.duplicate_control', controlledCharacterId)
  }

  if (controlledCharacterId && input.controlledCharacter.kind === 'present') {
    if (!input.controlledCharacter.exists) {
      return finish('integrity.missing_character', controlledCharacterId)
    }

    if (input.controlledCharacter.ownerUserId !== userId) {
      return finish('integrity.unowned_character', controlledCharacterId)
    }

    const participationCampaignId = input.controlledCharacterOpenParticipationCampaignId
    if (participationCampaignId && participationCampaignId !== campaignId) {
      return finish('integrity.cross_campaign', controlledCharacterId)
    }
  }

  if (ownedInCampaign.length > 1) {
    const allOwnedByUser = ownedInCampaign.every(
      (participation) => participation.ownerUserId === userId,
    )
    const controlsAParticipatingCharacter =
      controlledCharacterId !== null &&
      ownedInCampaign.some((participation) => participation.characterId === controlledCharacterId)
    if (
      role === 'pc' &&
      allOwnedByUser &&
      controlsAParticipatingCharacter &&
      controlledCharacterId &&
      input.controlledCharacter.kind === 'present' &&
      input.controlledCharacter.exists &&
      input.controlledCharacter.ownerUserId === userId &&
      input.controlledCharacterOpenParticipationCampaignId === campaignId
    ) {
      return finish(
        'ready',
        controlledCharacterId,
        ownedInCampaign.map((participation) => participation.characterId),
      )
    }
    return finish('integrity.multiple_participations', controlledCharacterId)
  }

  const soleOwnedParticipation = ownedInCampaign.length === 1 ? ownedInCampaign[0]! : null

  if (
    soleOwnedParticipation &&
    controlledCharacterId &&
    controlledCharacterId !== soleOwnedParticipation.characterId
  ) {
    return finish('integrity.disjoint', controlledCharacterId)
  }

  if (role !== 'pc' && (controlledCharacterId !== null || ownedInCampaign.length > 0)) {
    return finish('integrity.control_on_non_pc', controlledCharacterId)
  }

  if (role === 'pc') {
    if (soleOwnedParticipation && controlledCharacterId === null) {
      return finish('repair.participation_without_control', controlledCharacterId)
    }

    if (
      controlledCharacterId &&
      input.controlledCharacter.kind === 'present' &&
      input.controlledCharacter.exists &&
      input.controlledCharacter.ownerUserId === userId &&
      input.controlledCharacterOpenParticipationCampaignId === null
    ) {
      return finish('repair.control_without_participation', controlledCharacterId)
    }

    if (controlledCharacterId === null && ownedInCampaign.length === 0) {
      return finish('awaiting_assignment', controlledCharacterId)
    }

    if (soleOwnedParticipation && controlledCharacterId === soleOwnedParticipation.characterId) {
      return finish('ready', controlledCharacterId)
    }
  }

  if (role === 'owner' || role === 'co-owner') {
    if (controlledCharacterId === null && ownedInCampaign.length === 0) {
      return finish('manager', controlledCharacterId)
    }
  }

  if (role === 'observer' && controlledCharacterId === null && ownedInCampaign.length === 0) {
    return finish('observer', controlledCharacterId)
  }

  // Unreachable when facts are complete; default to the strictest integrity arm for PCs.
  return finish('integrity.control_on_non_pc', controlledCharacterId)
}

function finish(
  health: CampaignMemberHealthArm,
  controlledCharacterId: string | null,
  readyPcCharacterIds?: readonly string[],
): CampaignMemberRelationshipResult {
  return {
    health,
    pcCharacterIds: resolvePcCharacterIdsFromHealth(
      health,
      controlledCharacterId,
      readyPcCharacterIds,
    ),
  }
}
