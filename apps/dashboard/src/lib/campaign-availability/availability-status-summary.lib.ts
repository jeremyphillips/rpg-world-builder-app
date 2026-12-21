import type { FieldGroupSummary } from '@rpg/ui/form'

export const AVAILABILITY_STATUS_AVAILABLE = {
  label: 'Available',
  tone: 'success',
  indicator: 'dot',
} as const

export const AVAILABILITY_STATUS_UNAVAILABLE = {
  label: 'Unavailable',
  tone: 'warning',
  indicator: 'inactive',
} as const

export type AvailabilityBroadStatusLabel =
  | typeof AVAILABILITY_STATUS_AVAILABLE.label
  | typeof AVAILABILITY_STATUS_UNAVAILABLE.label

/** Selects the shared broad Available / Unavailable status chip metadata. */
export function selectAvailabilityStatus(available: boolean) {
  return available ? AVAILABILITY_STATUS_AVAILABLE : AVAILABILITY_STATUS_UNAVAILABLE
}

/** Plain broad status label for lists, filters, overlays, and master-detail headers. */
export function resolveAvailabilityStatusLabel(available: boolean): AvailabilityBroadStatusLabel {
  return selectAvailabilityStatus(available).label
}

/** Shared Available / Unavailable status chip for campaign and vocabulary availability. */
export function resolveAvailabilityStatusSummary(
  available: boolean,
  detail?: string,
): FieldGroupSummary {
  if (!available) {
    return {
      status: AVAILABILITY_STATUS_UNAVAILABLE,
      ...(detail ? { detail } : {}),
      chrome: { variant: 'accent', tone: 'warning', emphasis: 'faint' },
    }
  }

  return {
    status: AVAILABILITY_STATUS_AVAILABLE,
    ...(detail ? { detail } : {}),
  }
}

export function resolveVocabularyAvailabilitySummary(available: boolean): FieldGroupSummary {
  return resolveAvailabilityStatusSummary(available)
}
