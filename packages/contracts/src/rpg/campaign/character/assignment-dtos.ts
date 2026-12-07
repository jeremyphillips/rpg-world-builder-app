import { z } from 'zod'

import { characterCampaignEligibilitySchema } from './eligibility-contracts'

// ---------------------------------------------------------------------------
// Shared campaign character assignment DTOs — used by invite and membership flows.
// ---------------------------------------------------------------------------

export const campaignEligibleCharacterSchema = z.object({
  characterId: z.string().min(1),
  name: z.string().min(1),
  summary: z.string(),
  eligibility: characterCampaignEligibilitySchema,
})

export type CampaignEligibleCharacter = z.infer<typeof campaignEligibleCharacterSchema>

export const campaignEligibleCharactersResponseSchema = z.object({
  characters: z.array(campaignEligibleCharacterSchema),
})

export type CampaignEligibleCharactersResponse = z.infer<
  typeof campaignEligibleCharactersResponseSchema
>

export {
  CAMPAIGN_CHARACTER_ASSIGNMENT_OUTCOME_KINDS,
  campaignCharacterAssignmentOutcomeKindSchema,
  type CampaignCharacterAssignmentOutcomeKind,
  campaignCharacterAssignmentAppliedResultSchema,
  type CampaignCharacterAssignmentAppliedResult,
  campaignCharacterAssignmentRelationshipTransitionSchema,
  type CampaignCharacterAssignmentRelationshipTransition,
  campaignCharacterAssignmentIdempotentResultSchema,
  type CampaignCharacterAssignmentIdempotentResult,
  campaignCharacterAssignmentSuccessResultSchema,
  type CampaignCharacterAssignmentSuccessResult,
  campaignCharacterAssignmentAlreadyCompleteResultSchema,
  type CampaignCharacterAssignmentAlreadyCompleteResult,
  campaignCharacterAssignmentLostRaceResultSchema,
  type CampaignCharacterAssignmentLostRaceResult,
  campaignCharacterAssignmentConflictResultSchema,
  type CampaignCharacterAssignmentConflictResult,
  campaignCharacterAssignmentIntegrityResultSchema,
  type CampaignCharacterAssignmentIntegrityResult,
  campaignCharacterAssignmentTransactionsUnavailableResultSchema,
  type CampaignCharacterAssignmentTransactionsUnavailableResult,
  campaignCharacterAssignmentFailureOutcomeSchema,
  type CampaignCharacterAssignmentFailureOutcome,
  completeCampaignCharacterAssignmentResultSchema,
  type CompleteCampaignCharacterAssignmentResult,
  campaignCharacterAssignmentOutcomeHttpStatus,
  resolveCampaignCharacterAssignmentNavigationCharacterId,
} from './assignment-operation-outcomes'
