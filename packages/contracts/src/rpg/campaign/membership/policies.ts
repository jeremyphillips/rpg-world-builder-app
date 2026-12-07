import type { CampaignOverviewMemberOnboardingState } from '../campaign-overview-dtos'
import type { CampaignOnboardingAccessResult } from '../onboarding/resolve-access'
import { isCampaignManager } from '../is-campaign-manager'
import type { CampaignViewerStateResult } from '../viewer/resolve-state'
import type { CampaignViewerParticipationState } from '../viewer/resolve-participation'
import type { CampaignMemberHealthArm, CampaignMemberRelationshipResult } from './health'

function repairCharacterId(
  health: CampaignMemberHealthArm,
  controlledCharacterId: string | null,
  userOpenParticipationCharacterIds: readonly string[],
): string | null {
  if (health === 'repair.participation_without_control') {
    return userOpenParticipationCharacterIds[0] ?? null
  }
  if (health === 'repair.control_without_participation') {
    return controlledCharacterId
  }
  return null
}

/** Maps relationship health to list-row viewer state and recovery metadata. */
export function resolveCampaignViewerStateFromHealth({
  health,
  controlledCharacterId,
  userOwnedOpenParticipationCharacterIds,
}: {
  health: CampaignMemberHealthArm
  controlledCharacterId: string | null
  userOwnedOpenParticipationCharacterIds: readonly string[]
}): CampaignViewerStateResult {
  switch (health) {
    case 'ready':
      return { viewerState: { kind: 'ready' } }
    case 'manager':
    case 'observer':
      return { viewerState: { kind: 'ready' } }
    case 'awaiting_assignment':
      return {
        viewerState: { kind: 'onboarding_incomplete' },
        recoveryReason: 'no_controlled_character',
      }
    case 'repair.control_without_participation':
      return {
        viewerState: {
          kind: 'control_stale',
          characterId: controlledCharacterId!,
        },
        recoveryReason: 'controlled_character_without_open_participation',
      }
    case 'repair.participation_without_control': {
      const characterId =
        userOwnedOpenParticipationCharacterIds[0] ??
        repairCharacterId(health, controlledCharacterId, userOwnedOpenParticipationCharacterIds)
      if (!characterId) {
        return {
          viewerState: { kind: 'membership_integrity', health },
        }
      }
      return {
        viewerState: { kind: 'participation_missing', characterId },
        recoveryReason: 'open_participation_without_control',
      }
    }
    case 'integrity.duplicate_control':
    case 'integrity.missing_character':
    case 'integrity.unowned_character':
    case 'integrity.cross_campaign':
    case 'integrity.multiple_participations':
    case 'integrity.disjoint':
    case 'integrity.control_on_non_pc':
      return {
        viewerState: { kind: 'membership_integrity', health },
      }
    default: {
      const _exhaustive: never = health
      return _exhaustive
    }
  }
}

/** Maps relationship health to coarse participation labels. */
export function resolveCampaignViewerParticipationFromHealth(
  health: CampaignMemberHealthArm,
): CampaignViewerParticipationState {
  switch (health) {
    case 'ready':
      return 'active'
    case 'awaiting_assignment':
      return 'onboarding_incomplete'
    case 'manager':
      return 'staff'
    case 'observer':
      return 'observer'
    case 'repair.participation_without_control':
    case 'repair.control_without_participation':
      return 'invalid'
    default:
      if (health.startsWith('integrity.')) return 'invalid'
      return 'invalid'
  }
}

/** Maps relationship health to overview member onboarding labels. */
export function resolveCampaignOverviewMemberOnboardingStateFromHealth(
  health: CampaignMemberHealthArm,
): CampaignOverviewMemberOnboardingState | undefined {
  switch (health) {
    case 'ready':
      return 'character_added'
    case 'awaiting_assignment':
      return 'onboarding_incomplete'
    case 'repair.participation_without_control':
    case 'repair.control_without_participation':
      return 'membership_repair'
    default:
      if (health.startsWith('integrity.')) {
        return 'membership_integrity'
      }
      return undefined
  }
}

/** Onboarding GET/POST access policy over relationship health. */
export function resolveCampaignOnboardingAccessFromHealth({
  role,
  relationship,
  controlledCharacterId,
  userOwnedOpenParticipationCharacterIds,
}: {
  role: import('../../../shared/roles').CampaignRole
  relationship: CampaignMemberRelationshipResult
  controlledCharacterId: string | null
  userOwnedOpenParticipationCharacterIds: readonly string[]
}): CampaignOnboardingAccessResult {
  const { health, pcCharacterIds } = relationship

  if (isCampaignManager(role) || role === 'observer') {
    return { kind: 'forbidden', reason: 'not_player' }
  }

  if (health.startsWith('integrity.')) {
    return { kind: 'forbidden', reason: 'membership_invalid' }
  }

  if (health === 'ready') {
    const characterId = pcCharacterIds[0]
    if (!characterId) {
      return { kind: 'integrity_error', reason: 'ready_pc_without_active_character' }
    }
    return { kind: 'complete', characterId }
  }

  if (health === 'awaiting_assignment') {
    return { kind: 'eligible', mode: 'initial' }
  }

  if (health === 'repair.control_without_participation' && controlledCharacterId) {
    return { kind: 'eligible', mode: 'reconnect', characterId: controlledCharacterId }
  }

  if (health === 'repair.participation_without_control') {
    const characterId = userOwnedOpenParticipationCharacterIds[0]
    if (characterId) {
      return { kind: 'eligible', mode: 'reconnect', characterId }
    }
    return { kind: 'forbidden', reason: 'membership_invalid' }
  }

  return { kind: 'forbidden', reason: 'membership_invalid' }
}

/** @deprecated Use health-backed recovery helpers with viewer state kind checks. */
export function isCampaignHealthSelfRecoverable(health: CampaignMemberHealthArm): boolean {
  return (
    health === 'awaiting_assignment' ||
    health === 'repair.participation_without_control' ||
    health === 'repair.control_without_participation'
  )
}
