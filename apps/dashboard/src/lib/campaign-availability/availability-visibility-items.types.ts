import type { AvailabilityVisibilitySummary } from './availability-visibility-summary.lib'

/** Display fields shared by nav visibility and overview overlay supplements. */
export type AvailabilityVisibilityItemsSummary = Pick<
  AvailabilityVisibilitySummary,
  'countLabel' | 'accessibleActionName'
> & {
  actionLabel: string
}

export type AvailabilityVisibilityItemsProps = {
  summary: AvailabilityVisibilityItemsSummary | AvailabilityVisibilitySummary
  onAction: () => void
  compactCount?: boolean
}
