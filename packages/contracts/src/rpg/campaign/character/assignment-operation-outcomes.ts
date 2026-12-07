import { z } from 'zod'

import { campaignMemberHealthArmSchema } from '../membership/health'

// ---------------------------------------------------------------------------
// Campaign character assignment completion outcomes — HTTP-mapped operation results.
// ---------------------------------------------------------------------------

export const CAMPAIGN_CHARACTER_ASSIGNMENT_OUTCOME_KINDS = [
  'applied',
  'idempotent',
  'already_complete',
  'lost_race',
  'conflict',
  'integrity',
  'transactions_unavailable',
] as const

export const campaignCharacterAssignmentOutcomeKindSchema = z.enum(
  CAMPAIGN_CHARACTER_ASSIGNMENT_OUTCOME_KINDS,
)

export type CampaignCharacterAssignmentOutcomeKind = z.infer<
  typeof campaignCharacterAssignmentOutcomeKindSchema
>

export const campaignCharacterAssignmentRelationshipTransitionSchema = z.enum([
  'initial',
  'reconnect',
])

export type CampaignCharacterAssignmentRelationshipTransition = z.infer<
  typeof campaignCharacterAssignmentRelationshipTransitionSchema
>

export const campaignCharacterAssignmentAppliedResultSchema = z.object({
  outcome: z.literal('applied'),
  campaignId: z.string().min(1),
  characterId: z.string().min(1),
  transition: campaignCharacterAssignmentRelationshipTransitionSchema,
})

export type CampaignCharacterAssignmentAppliedResult = z.infer<
  typeof campaignCharacterAssignmentAppliedResultSchema
>

export const campaignCharacterAssignmentIdempotentResultSchema = z.object({
  outcome: z.literal('idempotent'),
  campaignId: z.string().min(1),
  characterId: z.string().min(1),
})

export type CampaignCharacterAssignmentIdempotentResult = z.infer<
  typeof campaignCharacterAssignmentIdempotentResultSchema
>

export const campaignCharacterAssignmentSuccessResultSchema = z.discriminatedUnion('outcome', [
  campaignCharacterAssignmentAppliedResultSchema,
  campaignCharacterAssignmentIdempotentResultSchema,
])

export type CampaignCharacterAssignmentSuccessResult = z.infer<
  typeof campaignCharacterAssignmentSuccessResultSchema
>

export const campaignCharacterAssignmentAlreadyCompleteResultSchema = z.object({
  outcome: z.literal('already_complete'),
  campaignId: z.string().min(1),
  currentCharacterId: z.string().min(1),
})

export type CampaignCharacterAssignmentAlreadyCompleteResult = z.infer<
  typeof campaignCharacterAssignmentAlreadyCompleteResultSchema
>

export const campaignCharacterAssignmentLostRaceResultSchema = z.object({
  outcome: z.literal('lost_race'),
  campaignId: z.string().min(1),
  currentCharacterId: z.string().min(1).optional(),
})

export type CampaignCharacterAssignmentLostRaceResult = z.infer<
  typeof campaignCharacterAssignmentLostRaceResultSchema
>

export const campaignCharacterAssignmentConflictResultSchema = z.object({
  outcome: z.literal('conflict'),
  campaignId: z.string().min(1),
})

export type CampaignCharacterAssignmentConflictResult = z.infer<
  typeof campaignCharacterAssignmentConflictResultSchema
>

export const campaignCharacterAssignmentIntegrityResultSchema = z.object({
  outcome: z.literal('integrity'),
  campaignId: z.string().min(1),
  health: campaignMemberHealthArmSchema,
})

export type CampaignCharacterAssignmentIntegrityResult = z.infer<
  typeof campaignCharacterAssignmentIntegrityResultSchema
>

export const campaignCharacterAssignmentTransactionsUnavailableResultSchema = z.object({
  outcome: z.literal('transactions_unavailable'),
  campaignId: z.string().min(1),
})

export type CampaignCharacterAssignmentTransactionsUnavailableResult = z.infer<
  typeof campaignCharacterAssignmentTransactionsUnavailableResultSchema
>

export const campaignCharacterAssignmentFailureOutcomeSchema = z.discriminatedUnion('outcome', [
  campaignCharacterAssignmentAlreadyCompleteResultSchema,
  campaignCharacterAssignmentLostRaceResultSchema,
  campaignCharacterAssignmentConflictResultSchema,
  campaignCharacterAssignmentIntegrityResultSchema,
  campaignCharacterAssignmentTransactionsUnavailableResultSchema,
])

export type CampaignCharacterAssignmentFailureOutcome = z.infer<
  typeof campaignCharacterAssignmentFailureOutcomeSchema
>

export const completeCampaignCharacterAssignmentResultSchema = z.discriminatedUnion('outcome', [
  campaignCharacterAssignmentAppliedResultSchema,
  campaignCharacterAssignmentIdempotentResultSchema,
  campaignCharacterAssignmentAlreadyCompleteResultSchema,
  campaignCharacterAssignmentLostRaceResultSchema,
  campaignCharacterAssignmentConflictResultSchema,
  campaignCharacterAssignmentIntegrityResultSchema,
  campaignCharacterAssignmentTransactionsUnavailableResultSchema,
])

export type CompleteCampaignCharacterAssignmentResult = z.infer<
  typeof completeCampaignCharacterAssignmentResultSchema
>

/** Character sheet route target after a terminal assignment outcome (including already_complete). */
export function resolveCampaignCharacterAssignmentNavigationCharacterId(
  result: CompleteCampaignCharacterAssignmentResult,
): string | undefined {
  switch (result.outcome) {
    case 'applied':
    case 'idempotent':
      return result.characterId
    case 'already_complete':
      return result.currentCharacterId
    case 'lost_race':
      return result.currentCharacterId
    default:
      return undefined
  }
}

export function campaignCharacterAssignmentOutcomeHttpStatus(
  outcome: CampaignCharacterAssignmentOutcomeKind,
): number {
  switch (outcome) {
    case 'applied':
    case 'idempotent':
      return 200
    case 'already_complete':
    case 'lost_race':
    case 'conflict':
    case 'integrity':
      return 409
    case 'transactions_unavailable':
      return 503
    default: {
      const _exhaustive: never = outcome
      return _exhaustive
    }
  }
}
