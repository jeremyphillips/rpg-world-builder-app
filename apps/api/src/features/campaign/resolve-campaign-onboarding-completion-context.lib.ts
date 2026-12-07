import type { CompleteCampaignCharacterAssignmentResult } from '@rpg/contracts'
import {
  assignmentConflictOutcome,
  isIntegrityHealthArm,
  resolveIntegrityAssignmentOutcome,
  resolveReadyAssignmentCompletionOutcome,
} from '@rpg/contracts'

import { loadCampaignOnboardingGate } from './load-campaign-onboarding-gate.lib'
import { loadCampaignMemberRelationshipForUser } from './membership/load-campaign-member-relationship.lib'
import { throwFromCampaignOnboardingGate } from './map-campaign-onboarding-gate-error.lib'

export type CampaignOnboardingCharacterSource =
  | { kind: 'new' }
  | { kind: 'existing'; characterId: string }

export type CampaignOnboardingCompletionContext = {
  campaignId: string
  membershipId: string
}

export type CampaignOnboardingCompletionContextResult =
  | { kind: 'terminal'; result: CompleteCampaignCharacterAssignmentResult }
  | { kind: 'ready'; context: CampaignOnboardingCompletionContext }

export async function resolveCampaignOnboardingCompletionContext({
  campaignId,
  userId,
  characterSource,
}: {
  campaignId: string
  userId: string
  characterSource: CampaignOnboardingCharacterSource
}): Promise<CampaignOnboardingCompletionContextResult> {
  const gate = await loadCampaignOnboardingGate({ campaignId, userId })

  if (gate.kind === 'complete') {
    const loaded = await loadCampaignMemberRelationshipForUser({ campaignId, userId })
    if (loaded && isIntegrityHealthArm(loaded.health)) {
      return {
        kind: 'terminal',
        result: resolveIntegrityAssignmentOutcome({ campaignId, health: loaded.health }),
      }
    }

    return {
      kind: 'terminal',
      result: resolveReadyAssignmentCompletionOutcome({
        campaignId,
        health: 'ready',
        controlledCharacterId: gate.characterId,
        characterSource,
      }),
    }
  }

  if (gate.kind === 'forbidden' && gate.reason === 'membership_invalid') {
    const loaded = await loadCampaignMemberRelationshipForUser({ campaignId, userId })
    if (loaded && isIntegrityHealthArm(loaded.health)) {
      return {
        kind: 'terminal',
        result: resolveIntegrityAssignmentOutcome({ campaignId, health: loaded.health }),
      }
    }
    throwFromCampaignOnboardingGate(gate)
  }

  if (gate.kind === 'not_found' || gate.kind === 'forbidden' || gate.kind === 'integrity_error') {
    throwFromCampaignOnboardingGate(gate)
  }

  if (gate.mode === 'reconnect') {
    if (characterSource.kind === 'new') {
      return { kind: 'terminal', result: assignmentConflictOutcome(campaignId) }
    }
    if (characterSource.characterId !== gate.characterId) {
      return { kind: 'terminal', result: assignmentConflictOutcome(campaignId) }
    }
  }

  return {
    kind: 'ready',
    context: {
      campaignId,
      membershipId: gate.membershipId,
    },
  }
}
