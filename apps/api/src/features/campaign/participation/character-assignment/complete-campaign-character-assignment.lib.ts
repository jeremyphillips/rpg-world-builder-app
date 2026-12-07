import {
  assignmentTransactionsUnavailableOutcome,
  type CompleteCampaignCharacterAssignmentResult,
  type CreateCharacterInput,
} from '@rpg/contracts'

import { HttpError } from '../../../../lib/http-error'
import { areMongoTransactionsEnabled } from '../../../../lib/mongo-transaction'
import { loadCampaignMemberRelationshipForMembership } from '../../membership/load-campaign-member-relationship.lib'
import {
  assertExistingCharacterEligible,
  assertNewCharacterBuildEligible,
  resolveExistingCharacterCandidate,
  resolveNewCharacterCandidate,
} from './resolve-campaign-character-candidates.lib'
import {
  executeExistingCharacterCompletion,
  executeNewCharacterCompletion,
} from './execute-campaign-character-completion.lib'
import { resolveCampaignCharacterEligibilityContext } from './resolve-campaign-character-eligibility-context.lib'
import {
  controlPreImageForLoadedRelationship,
  resolveAssignmentOutcomeAfterControlPreconditionFailed,
  resolveAssignmentOutcomeBeforeWrite,
} from './resolve-campaign-character-assignment-write-outcome.lib'

export type CampaignCharacterAssignmentCharacterSource =
  | { kind: 'new'; characterInput: CreateCharacterInput }
  | { kind: 'existing'; characterId: string }

export async function completeCampaignCharacterAssignment({
  userId,
  campaignId,
  membershipId,
  characterSource,
}: {
  userId: string
  campaignId: string
  membershipId: string
  characterSource: CampaignCharacterAssignmentCharacterSource
}): Promise<CompleteCampaignCharacterAssignmentResult> {
  const loaded = await loadCampaignMemberRelationshipForMembership({ campaignId, membershipId })
  if (!loaded) {
    throw new HttpError(404, 'not_found', 'Campaign membership not found.')
  }

  const candidate =
    characterSource.kind === 'new'
      ? await resolveNewCharacterCandidate({
          campaignId,
          userId,
          characterCreateInput: characterSource.characterInput,
        })
      : await resolveExistingCharacterCandidate({
          userId,
          characterId: characterSource.characterId,
        })

  const eligibilityContext = await resolveCampaignCharacterEligibilityContext(campaignId)

  if (candidate.kind === 'new') {
    await assertNewCharacterBuildEligible({
      campaignId,
      userId,
      candidate,
      eligibilityContext,
    })
  } else {
    await assertExistingCharacterEligible({
      campaignId,
      userId,
      candidate,
      eligibilityContext,
    })
  }

  const preWriteOutcome = resolveAssignmentOutcomeBeforeWrite({
    campaignId,
    loaded,
    characterSource,
    characterId:
      candidate.kind === 'existing'
        ? candidate.character.id
        : (loaded.input.controlledCharacterId ?? ''),
  })

  if (preWriteOutcome) {
    return preWriteOutcome
  }

  if (!areMongoTransactionsEnabled()) {
    return assignmentTransactionsUnavailableOutcome(campaignId)
  }

  const expectedControlledCharacterId = controlPreImageForLoadedRelationship({
    loaded,
    characterId:
      candidate.kind === 'existing'
        ? candidate.character.id
        : (loaded.input.controlledCharacterId ?? ''),
  })

  try {
    if (candidate.kind === 'new') {
      const { characterId } = await executeNewCharacterCompletion({
        campaignId,
        membershipId,
        userId,
        parsedInput: candidate.parsedInput,
        expectedControlledCharacterId,
      })

      return {
        outcome: 'applied',
        campaignId,
        characterId,
      }
    }

    await executeExistingCharacterCompletion({
      campaignId,
      membershipId,
      characterId: candidate.character.id,
      expectedControlledCharacterId,
    })

    return {
      outcome: 'applied',
      campaignId,
      characterId: candidate.character.id,
    }
  } catch (error) {
    if (error instanceof HttpError && error.status === 409) {
      const reloaded = await loadCampaignMemberRelationshipForMembership({
        campaignId,
        membershipId,
      })
      if (reloaded) {
        return resolveAssignmentOutcomeAfterControlPreconditionFailed({
          campaignId,
          loaded: reloaded,
        })
      }
    }
    throw error
  }
}
