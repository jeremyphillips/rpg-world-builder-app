import { z } from 'zod'

import type { CampaignRole } from '../../../shared/roles'
import type { CampaignOverviewMemberOnboardingState } from '../campaign-overview-dtos'
import { isCampaignManager } from '../is-campaign-manager'

// ---------------------------------------------------------------------------
// Campaign viewer participation — coarse resolver for membership + open roster.
// ---------------------------------------------------------------------------

export const CAMPAIGN_VIEWER_PARTICIPATION_STATES = [
  'onboarding_incomplete',
  'active',
  'staff',
  'observer',
  'none',
  'invalid',
] as const

export const campaignViewerParticipationStateSchema = z.enum(CAMPAIGN_VIEWER_PARTICIPATION_STATES)

export type CampaignViewerParticipationState = z.infer<
  typeof campaignViewerParticipationStateSchema
>

export type CampaignViewerParticipationInput = {
  /** `null` when the viewer has no membership in the campaign. */
  role: CampaignRole | null
  controlledCharacterId: string | null
  /** Owned open participations in this campaign for health-backed policies. */
  userOwnedOpenParticipationCharacterIds: string[]
  /** @deprecated Derived roster slice; prefer `userOwnedOpenParticipationCharacterIds`. */
  openParticipatingCharacterIds?: string[]
}

function resolvePcParticipationState(
  controlledCharacterId: string | null,
  userOwnedOpenParticipationCharacterIds: string[],
): Extract<CampaignViewerParticipationState, 'active' | 'onboarding_incomplete' | 'invalid'> {
  if (
    controlledCharacterId &&
    userOwnedOpenParticipationCharacterIds.includes(controlledCharacterId)
  ) {
    return 'active'
  }

  if (controlledCharacterId === null && userOwnedOpenParticipationCharacterIds.length === 0) {
    return 'onboarding_incomplete'
  }

  return 'invalid'
}

/**
 * Derives the viewer's coarse campaign participation state from membership control
 * and open PC participations. Session drafts and invite status must not influence
 * this resolver. For actionable recovery/nav state, use
 * `resolveCampaignViewerStateFromRelationship` or `resolveCampaignViewerStateFromHealth`.
 */
export function resolveCampaignViewerParticipation(
  input: CampaignViewerParticipationInput,
): CampaignViewerParticipationState {
  const { role, controlledCharacterId, userOwnedOpenParticipationCharacterIds } = input

  if (role === null) return 'none'
  if (isCampaignManager(role)) return 'staff'
  if (role === 'observer') return 'observer'
  if (role !== 'pc') return 'invalid'

  return resolvePcParticipationState(controlledCharacterId, userOwnedOpenParticipationCharacterIds)
}

/** Maps coarse participation output to overview member onboarding labels for PC members. */
export function resolveCampaignOverviewMemberOnboardingState(
  state: CampaignViewerParticipationState,
): CampaignOverviewMemberOnboardingState | undefined {
  switch (state) {
    case 'active':
      return 'character_added'
    case 'onboarding_incomplete':
      return 'onboarding_incomplete'
    default:
      return undefined
  }
}
