import type { Response } from 'express'
import {
  campaignCharacterAssignmentOutcomeHttpStatus,
  type CompleteCampaignCharacterAssignmentResult,
} from '@rpg/contracts'

export function respondWithCampaignCharacterAssignmentOutcome(
  res: Response,
  result: CompleteCampaignCharacterAssignmentResult,
): void {
  res.status(campaignCharacterAssignmentOutcomeHttpStatus(result.outcome)).json(result)
}
