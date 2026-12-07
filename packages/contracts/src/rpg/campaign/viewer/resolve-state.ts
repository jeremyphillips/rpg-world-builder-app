import { z } from 'zod'

import { campaignMemberHealthArmSchema } from '../membership/health'
import { isCampaignManager } from '../is-campaign-manager'
import type { CampaignViewerParticipationInput } from './resolve-participation'
import { resolveCampaignViewerStateFromHealth } from '../membership/policies'
import {
  resolveCampaignMemberRelationship,
  type CampaignMemberHealthArm,
  type CampaignMemberRelationshipInput,
} from '../membership/health'

// ---------------------------------------------------------------------------
// Campaign viewer state — actionable recovery model for list rows and nav.
// ---------------------------------------------------------------------------

export const CAMPAIGN_RECOVERY_REASONS = [
  'no_controlled_character',
  'controlled_character_without_open_participation',
  'open_participation_without_control',
  'unsupported_membership_role',
] as const

export const campaignRecoveryReasonSchema = z.enum(CAMPAIGN_RECOVERY_REASONS)

export type CampaignRecoveryReason = z.infer<typeof campaignRecoveryReasonSchema>

export const campaignViewerStateReadySchema = z.object({ kind: z.literal('ready') })

export const campaignViewerStateOnboardingIncompleteSchema = z.object({
  kind: z.literal('onboarding_incomplete'),
})

export const campaignViewerStateParticipationMissingSchema = z.object({
  kind: z.literal('participation_missing'),
  characterId: z.string().min(1),
})

export const campaignViewerStateControlStaleSchema = z.object({
  kind: z.literal('control_stale'),
  characterId: z.string().min(1),
})

export const campaignViewerStateMembershipInvalidSchema = z.object({
  kind: z.literal('membership_invalid'),
})

export const campaignViewerStateMembershipIntegritySchema = z.object({
  kind: z.literal('membership_integrity'),
  health: campaignMemberHealthArmSchema,
})

export const campaignViewerStateSchema = z.discriminatedUnion('kind', [
  campaignViewerStateReadySchema,
  campaignViewerStateOnboardingIncompleteSchema,
  campaignViewerStateParticipationMissingSchema,
  campaignViewerStateControlStaleSchema,
  campaignViewerStateMembershipInvalidSchema,
  campaignViewerStateMembershipIntegritySchema,
])

export type CampaignViewerState = z.infer<typeof campaignViewerStateSchema>

export type CampaignViewerStateResult = {
  viewerState: CampaignViewerState
  recoveryReason?: CampaignRecoveryReason
}

/** Filters campaign-wide open participations to viewer-relevant characters. */
export function filterViewerOpenParticipatingCharacterIds({
  controlledCharacterId,
  openParticipatingCharacterIds,
  userCharacterIds,
}: {
  controlledCharacterId: string | null
  openParticipatingCharacterIds: readonly string[]
  userCharacterIds: readonly string[]
}): string[] {
  const userCharacterIdSet = new Set(userCharacterIds)
  return openParticipatingCharacterIds.filter(
    (characterId) => controlledCharacterId === characterId || userCharacterIdSet.has(characterId),
  )
}

export type CampaignViewerStateFromRelationshipInput = CampaignMemberRelationshipInput & {
  userOwnedOpenParticipationCharacterIds: readonly string[]
}

/** Derives actionable viewer state from relationship health (policy). */
export function resolveCampaignViewerStateFromRelationship(
  input: CampaignViewerStateFromRelationshipInput,
): CampaignViewerStateResult {
  const { health } = resolveCampaignMemberRelationship(input)
  return resolveCampaignViewerStateFromHealth({
    health,
    controlledCharacterId: input.controlledCharacterId,
    userOwnedOpenParticipationCharacterIds: input.userOwnedOpenParticipationCharacterIds,
  })
}

/** @deprecated Prefer `resolveCampaignViewerStateFromRelationship` with loader facts. */
export function resolveCampaignViewerState(
  input: CampaignViewerParticipationInput,
): CampaignViewerStateResult {
  const { role, controlledCharacterId, userOwnedOpenParticipationCharacterIds } = input

  if (role === null) {
    return {
      viewerState: { kind: 'membership_invalid' },
      recoveryReason: 'unsupported_membership_role',
    }
  }

  if (isCampaignManager(role) || role === 'observer') {
    return { viewerState: { kind: 'ready' } }
  }

  if (role !== 'pc') {
    return {
      viewerState: { kind: 'membership_invalid' },
      recoveryReason: 'unsupported_membership_role',
    }
  }

  return resolveCampaignViewerStateFromHealth({
    health: inferLegacyPcHealth(controlledCharacterId, userOwnedOpenParticipationCharacterIds),
    controlledCharacterId,
    userOwnedOpenParticipationCharacterIds,
  })
}

function inferLegacyPcHealth(
  controlledCharacterId: string | null,
  userOwnedOpenParticipationCharacterIds: readonly string[],
): CampaignMemberHealthArm {
  const openIds = userOwnedOpenParticipationCharacterIds
  if (controlledCharacterId && openIds.includes(controlledCharacterId)) {
    return 'ready'
  }
  if (controlledCharacterId) {
    return 'repair.control_without_participation'
  }
  if (openIds.length > 0) {
    return 'repair.participation_without_control'
  }
  return 'awaiting_assignment'
}
