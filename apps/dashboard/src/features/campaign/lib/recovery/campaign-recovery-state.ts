import type { CampaignListItem, CampaignViewerState } from '@rpg/contracts'

export type CampaignRecoveryState =
  | { kind: 'ready' }
  | { kind: 'onboarding_incomplete' }
  | { kind: 'control_stale'; characterId: string }
  | { kind: 'participation_missing'; characterId: string }
  | { kind: 'membership_invalid' }
  | { kind: 'membership_integrity' }

export function resolveCampaignRecoveryState(
  campaign: Pick<CampaignListItem, 'viewerState'>,
): CampaignRecoveryState {
  const { viewerState } = campaign

  switch (viewerState.kind) {
    case 'onboarding_incomplete':
      return { kind: 'onboarding_incomplete' }
    case 'control_stale':
      return { kind: 'control_stale', characterId: viewerState.characterId }
    case 'participation_missing':
      return { kind: 'participation_missing', characterId: viewerState.characterId }
    case 'membership_invalid':
      return { kind: 'membership_invalid' }
    case 'membership_integrity':
      return { kind: 'membership_integrity' }
    default:
      return { kind: 'ready' }
  }
}

export function isCampaignRecoveryRequired(state: CampaignRecoveryState): boolean {
  return state.kind !== 'ready'
}

export function isCampaignSelfRecoverable(state: CampaignRecoveryState): boolean {
  return (
    state.kind === 'onboarding_incomplete' ||
    state.kind === 'control_stale' ||
    state.kind === 'participation_missing'
  )
}

export function isCampaignOnboardingIncomplete(state: CampaignRecoveryState): boolean {
  return state.kind === 'onboarding_incomplete'
}

export function isCampaignReconnectRequired(state: CampaignRecoveryState): boolean {
  return state.kind === 'control_stale' || state.kind === 'participation_missing'
}

export function isCampaignMembershipInvalid(state: CampaignRecoveryState): boolean {
  return state.kind === 'membership_invalid' || state.kind === 'membership_integrity'
}

export function resolveRecoveryCharacterId(state: CampaignRecoveryState): string | undefined {
  if (state.kind === 'control_stale' || state.kind === 'participation_missing') {
    return state.characterId
  }

  return undefined
}

export function viewerStateFromRecoveryKind(
  kind: 'control_stale' | 'participation_missing',
  characterId: string,
): CampaignViewerState
export function viewerStateFromRecoveryKind(
  kind: Exclude<CampaignRecoveryState['kind'], 'control_stale' | 'participation_missing'>,
): CampaignViewerState
export function viewerStateFromRecoveryKind(
  kind: CampaignRecoveryState['kind'],
  characterId?: string,
): CampaignViewerState {
  switch (kind) {
    case 'onboarding_incomplete':
      return { kind: 'onboarding_incomplete' }
    case 'control_stale':
      return { kind: 'control_stale', characterId: characterId! }
    case 'participation_missing':
      return { kind: 'participation_missing', characterId: characterId! }
    case 'membership_invalid':
      return { kind: 'membership_invalid' }
    case 'membership_integrity':
      return { kind: 'membership_integrity', health: 'integrity.disjoint' }
    default:
      return { kind: 'ready' }
  }
}
