import type { CampaignAvailabilityFilter } from '@rpg/contracts'

import { formatAvailabilityCountSummary } from '@/features/content/lib/campaign-access/availability-count-summary.lib'

export type AvailabilityVisibilityInput = {
  mode: CampaignAvailabilityFilter
  unavailableCount: number
  availableCount?: number
}

export type AvailabilityVisibilityActionLabel = 'Show' | 'Hide'

export type AvailabilityVisibilitySummary = {
  countLabel: string
  actionLabel: AvailabilityVisibilityActionLabel
  nextMode: 'available' | 'all'
  accessibleActionName: string
}

export const AVAILABILITY_VISIBILITY_SHOW_LABEL = 'Show' as const
export const AVAILABILITY_VISIBILITY_HIDE_LABEL = 'Hide' as const

/** Compact unavailable-count segment, for example `1 unavailable`. */
export function formatUnavailableCountLabel(count: number): string {
  return count === 1 ? '1 unavailable' : `${count} unavailable`
}

export function formatShowAllCampaignAvailabilityAriaLabel(): string {
  return 'Show all campaign availability states'
}

export function formatHideUnavailableAriaLabel(): string {
  return 'Hide unavailable items'
}

function resolveAvailabilityVisibilityAction(mode: CampaignAvailabilityFilter) {
  if (mode === 'unavailable') return null
  if (mode === 'available') {
    return {
      actionLabel: AVAILABILITY_VISIBILITY_SHOW_LABEL,
      nextMode: 'all' as const,
      accessibleActionName: formatShowAllCampaignAvailabilityAriaLabel(),
    }
  }
  return {
    actionLabel: AVAILABILITY_VISIBILITY_HIDE_LABEL,
    nextMode: 'available' as const,
    accessibleActionName: formatHideUnavailableAriaLabel(),
  }
}

/**
 * Shared visibility supplement decision for overview tables and master-detail panels.
 * `unavailableCount` is rows matching the current non-availability scope.
 */
export function resolveAvailabilityVisibilitySummary(
  input: AvailabilityVisibilityInput,
): AvailabilityVisibilitySummary | null {
  if (input.mode === 'unavailable' || input.unavailableCount <= 0) return null

  const action = resolveAvailabilityVisibilityAction(input.mode)
  if (!action) return null

  const countLabel =
    input.availableCount !== undefined && input.availableCount > 0
      ? formatAvailabilityCountSummary(input.availableCount, input.unavailableCount)
      : formatUnavailableCountLabel(input.unavailableCount)

  return {
    countLabel,
    ...action,
  }
}

export type AvailabilitySummarySupplement = {
  label: string
  actionLabel: AvailabilityVisibilityActionLabel
}

/** @deprecated Import `resolveAvailabilityVisibilitySummary` — kept for transitional re-exports. */
export function resolveAvailabilitySummarySupplement(
  input: AvailabilityVisibilityInput,
): AvailabilitySummarySupplement | null {
  const resolved = resolveAvailabilityVisibilitySummary(input)
  if (!resolved) return null
  return { label: resolved.countLabel, actionLabel: resolved.actionLabel }
}
