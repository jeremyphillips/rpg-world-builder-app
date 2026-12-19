import {
  resolveContentCampaignAccess,
  type ContentCampaignAccessPatch,
  type ResolvedContentCampaignAccess,
} from '@rpg/contracts'

import { toCampaignAccessPatch } from '../../campaign-access/campaign-access-state'
import {
  allowedChildParticipantIds,
  isChildVisibilityModeAllowed,
} from '../../campaign-access/campaign-access-parent-narrowing.lib'
import type { MasterDetailAvailabilityRecovery } from './master-detail-availability-capability.types'
import {
  MASTER_DETAIL_CONFIGURE_AVAILABILITY_LABEL,
  MASTER_DETAIL_MAKE_AVAILABLE_LABEL,
} from './master-detail-availability-copy'

function readCampaignAccessRow(values: Record<string, unknown>): ContentCampaignAccessPatch {
  return toCampaignAccessPatch({
    available: values.available as boolean | undefined,
    visibilityMode: values.visibilityMode as ContentCampaignAccessPatch['visibilityMode'],
    participantIds: (values.participantIds as string[] | undefined) ?? [],
  })
}

function campaignAccessCanEnableImmediately(
  parentAccess: ResolvedContentCampaignAccess,
  rowValues: Record<string, unknown>,
): boolean {
  if (!parentAccess.available) return false
  const patch = readCampaignAccessRow(rowValues)
  const resolved = resolveContentCampaignAccess(patch)
  if (
    !resolved.visibilityMode ||
    !isChildVisibilityModeAllowed(parentAccess, resolved.visibilityMode)
  ) {
    return false
  }
  if (resolved.visibilityMode === 'specific_players') {
    const allowed = allowedChildParticipantIds(parentAccess)
    const participantIds = resolved.participantIds ?? []
    if (participantIds.length === 0) return false
    if (allowed) {
      const allowedSet = new Set(allowed)
      if (!participantIds.every((id) => allowedSet.has(id))) return false
    }
  }
  return true
}

export function resolveBooleanAvailabilityRecovery(input: {
  isAvailable: boolean
  onEnable: () => void
}): MasterDetailAvailabilityRecovery | undefined {
  if (input.isAvailable) return undefined
  return {
    kind: 'make-available',
    label: MASTER_DETAIL_MAKE_AVAILABLE_LABEL,
    onActivate: input.onEnable,
  }
}

export function resolveCampaignAccessAvailabilityRecovery(input: {
  isAvailable: boolean
  parentAccess: ResolvedContentCampaignAccess
  rowValues: Record<string, unknown>
  onMakeAvailable: () => void
  onConfigure: () => void
}): MasterDetailAvailabilityRecovery | undefined {
  if (input.isAvailable) return undefined
  if (!input.parentAccess.available) return undefined
  if (campaignAccessCanEnableImmediately(input.parentAccess, input.rowValues)) {
    return {
      kind: 'make-available',
      label: MASTER_DETAIL_MAKE_AVAILABLE_LABEL,
      onActivate: input.onMakeAvailable,
    }
  }
  return {
    kind: 'configure-availability',
    label: MASTER_DETAIL_CONFIGURE_AVAILABILITY_LABEL,
    onActivate: input.onConfigure,
  }
}
