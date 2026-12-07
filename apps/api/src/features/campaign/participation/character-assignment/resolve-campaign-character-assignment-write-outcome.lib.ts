import type { CompleteCampaignCharacterAssignmentResult } from '@rpg/contracts'
import {
  assignmentConflictOutcome,
  isIntegrityHealthArm,
  resolveAssignmentWriteControlPreImage,
  resolveIntegrityAssignmentOutcome,
  resolveLostRaceOutcomeAfterFailedWrite,
  resolveReadyAssignmentCompletionOutcome,
} from '@rpg/contracts'

import { HttpError } from '../../../../lib/http-error'
import type { LoadedCampaignMemberRelationship } from '../../membership/load-campaign-member-relationship.lib'
import type { CampaignCharacterAssignmentCharacterSource } from './complete-campaign-character-assignment.lib'

export function resolveAssignmentOutcomeBeforeWrite({
  campaignId,
  loaded,
  characterSource,
  characterId,
}: {
  campaignId: string
  loaded: LoadedCampaignMemberRelationship
  characterSource: CampaignCharacterAssignmentCharacterSource
  characterId: string
}): CompleteCampaignCharacterAssignmentResult | null {
  const { health } = loaded
  const { controlledCharacterId } = loaded.input

  if (isIntegrityHealthArm(health)) {
    return resolveIntegrityAssignmentOutcome({ campaignId, health })
  }

  if (health === 'ready') {
    return resolveReadyAssignmentCompletionOutcome({
      campaignId,
      health,
      controlledCharacterId,
      characterSource:
        characterSource.kind === 'new'
          ? { kind: 'new' }
          : { kind: 'existing', characterId: characterSource.characterId },
    })
  }

  if (health.startsWith('repair.')) {
    if (characterSource.kind === 'new') {
      return assignmentConflictOutcome(campaignId)
    }

    if (health === 'repair.participation_without_control') {
      const repairCharacterId = loaded.userOwnedOpenParticipationCharacterIds[0]
      if (!repairCharacterId || characterSource.characterId !== repairCharacterId) {
        return assignmentConflictOutcome(campaignId)
      }
    }
  }

  const preImage = resolveAssignmentWriteControlPreImage({
    health,
    controlledCharacterId,
    characterId,
  })

  if (preImage === 'conflict') {
    return assignmentConflictOutcome(campaignId)
  }

  return null
}

export function resolveAssignmentOutcomeAfterControlPreconditionFailed({
  campaignId,
  loaded,
}: {
  campaignId: string
  loaded: LoadedCampaignMemberRelationship
}): CompleteCampaignCharacterAssignmentResult {
  return resolveLostRaceOutcomeAfterFailedWrite({
    campaignId,
    health: loaded.health,
    controlledCharacterId: loaded.input.controlledCharacterId,
  })
}

export function controlPreImageForLoadedRelationship({
  loaded,
  characterId,
}: {
  loaded: LoadedCampaignMemberRelationship
  characterId: string
}): string | null {
  const preImage = resolveAssignmentWriteControlPreImage({
    health: loaded.health,
    controlledCharacterId: loaded.input.controlledCharacterId,
    characterId,
  })

  if (preImage === 'conflict') {
    throw HttpError.conflict('Campaign membership is not eligible for this character assignment.')
  }

  return preImage
}
