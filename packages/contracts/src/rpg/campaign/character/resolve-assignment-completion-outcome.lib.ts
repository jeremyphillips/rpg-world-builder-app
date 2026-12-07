import type { CampaignMemberHealthArm } from '../membership/health'
import { resolvePcCharacterIdsFromHealth } from '../membership/health'
import type {
  CampaignCharacterAssignmentAlreadyCompleteResult,
  CampaignCharacterAssignmentConflictResult,
  CampaignCharacterAssignmentIdempotentResult,
  CampaignCharacterAssignmentIntegrityResult,
  CampaignCharacterAssignmentTransactionsUnavailableResult,
  CompleteCampaignCharacterAssignmentResult,
} from './assignment-operation-outcomes'

export type AssignmentCompletionCharacterSource =
  | { kind: 'new' }
  | { kind: 'existing'; characterId: string }

export function resolveReadyAssignmentCompletionOutcome({
  campaignId,
  health,
  controlledCharacterId,
  characterSource,
}: {
  campaignId: string
  health: CampaignMemberHealthArm
  controlledCharacterId: string | null
  characterSource: AssignmentCompletionCharacterSource
}): CampaignCharacterAssignmentIdempotentResult | CampaignCharacterAssignmentAlreadyCompleteResult {
  const [currentCharacterId] = resolvePcCharacterIdsFromHealth(health, controlledCharacterId)
  if (!currentCharacterId) {
    throw new Error('ready health requires a controlled character id for completion outcomes')
  }

  if (characterSource.kind === 'existing' && characterSource.characterId === currentCharacterId) {
    return {
      outcome: 'idempotent',
      campaignId,
      characterId: currentCharacterId,
    }
  }

  return {
    outcome: 'already_complete',
    campaignId,
    currentCharacterId,
  }
}

export function resolveIntegrityAssignmentOutcome({
  campaignId,
  health,
}: {
  campaignId: string
  health: CampaignMemberHealthArm
}): CampaignCharacterAssignmentIntegrityResult {
  return {
    outcome: 'integrity',
    campaignId,
    health,
  }
}

export function assignmentConflictOutcome(
  campaignId: string,
): CampaignCharacterAssignmentConflictResult {
  return {
    outcome: 'conflict',
    campaignId,
  }
}

export function assignmentTransactionsUnavailableOutcome(
  campaignId: string,
): CampaignCharacterAssignmentTransactionsUnavailableResult {
  return {
    outcome: 'transactions_unavailable',
    campaignId,
  }
}

export function isIntegrityHealthArm(health: CampaignMemberHealthArm): boolean {
  return health.startsWith('integrity.')
}

export function resolveLostRaceOutcomeAfterFailedWrite({
  campaignId,
  health,
  controlledCharacterId,
}: {
  campaignId: string
  health: CampaignMemberHealthArm
  controlledCharacterId: string | null
}): Extract<CompleteCampaignCharacterAssignmentResult, { outcome: 'lost_race' }> {
  const [currentCharacterId] = resolvePcCharacterIdsFromHealth(health, controlledCharacterId)

  return {
    outcome: 'lost_race',
    campaignId,
    ...(health === 'ready' && currentCharacterId ? { currentCharacterId } : {}),
  }
}

export function resolveCampaignCharacterAssignmentRelationshipTransition(
  health: CampaignMemberHealthArm,
): 'initial' | 'reconnect' | null {
  if (health === 'awaiting_assignment') {
    return 'initial'
  }

  if (
    health === 'repair.participation_without_control' ||
    health === 'repair.control_without_participation'
  ) {
    return 'reconnect'
  }

  return null
}

export function resolveAssignmentWriteControlPreImage({
  health,
  controlledCharacterId,
  characterId,
}: {
  health: CampaignMemberHealthArm
  controlledCharacterId: string | null
  characterId: string
}): string | null | 'conflict' {
  switch (health) {
    case 'awaiting_assignment':
      return null
    case 'repair.participation_without_control':
      return null
    case 'repair.control_without_participation':
      return controlledCharacterId === characterId ? characterId : 'conflict'
    default:
      return 'conflict'
  }
}
