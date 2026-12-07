import {
  assignmentTransactionsUnavailableOutcome,
  type CompleteCampaignCharacterAssignmentResult,
  type CharacterBuilderDraft,
} from '@rpg/contracts'

import { HttpError } from '../../../../lib/http-error'
import { areMongoTransactionsEnabled } from '../../../../lib/mongo-transaction'
import { CharacterModel } from '../../../character/character.model'
import { loadCampaignMemberRelationshipForMembership } from '../../membership/load-campaign-member-relationship.lib'
import { isCharacterDeleteInFlight } from '../../membership/character-relationship-write-flight.lib'
import { findOpenParticipation } from '../campaign-character-participation.repository'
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
  | { kind: 'new'; draft: CharacterBuilderDraft }
  | { kind: 'existing'; characterId: string }

async function evaluateAppliedAssignmentPersistence({
  campaignId,
  membershipId,
  characterId,
}: {
  campaignId: string
  membershipId: string
  characterId: string
}): Promise<CompleteCampaignCharacterAssignmentResult> {
  const reloaded = await loadCampaignMemberRelationshipForMembership({ campaignId, membershipId })
  if (!reloaded) {
    throw new HttpError(404, 'not_found', 'Campaign membership not found.')
  }

  const [characterDoc, participation] = await Promise.all([
    CharacterModel.findById(characterId).select('_id').lean(),
    findOpenParticipation({ campaignId, characterId }),
  ])

  if (!characterDoc || reloaded.input.controlledCharacterId !== characterId || !participation) {
    return resolveAssignmentOutcomeAfterControlPreconditionFailed({
      campaignId,
      loaded: reloaded,
    })
  }

  return {
    outcome: 'applied',
    campaignId,
    characterId,
  }
}

async function resolveAppliedAssignmentOutcomeAfterPersist({
  campaignId,
  membershipId,
  characterId,
}: {
  campaignId: string
  membershipId: string
  characterId: string
}): Promise<CompleteCampaignCharacterAssignmentResult> {
  const raceSettleDeadlineMs = 500
  const raceSettleIntervalMs = 10
  const deadline = Date.now() + raceSettleDeadlineMs

  while (isCharacterDeleteInFlight(characterId) && Date.now() < deadline) {
    const outcome = await evaluateAppliedAssignmentPersistence({
      campaignId,
      membershipId,
      characterId,
    })
    if (outcome.outcome !== 'applied') {
      return outcome
    }

    await new Promise((resolve) => setTimeout(resolve, raceSettleIntervalMs))
  }

  return evaluateAppliedAssignmentPersistence({
    campaignId,
    membershipId,
    characterId,
  })
}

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
          draft: characterSource.draft,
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

      return resolveAppliedAssignmentOutcomeAfterPersist({
        campaignId,
        membershipId,
        characterId,
      })
    }

    await executeExistingCharacterCompletion({
      campaignId,
      membershipId,
      characterId: candidate.character.id,
      expectedControlledCharacterId,
    })

    return resolveAppliedAssignmentOutcomeAfterPersist({
      campaignId,
      membershipId,
      characterId: candidate.character.id,
    })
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
