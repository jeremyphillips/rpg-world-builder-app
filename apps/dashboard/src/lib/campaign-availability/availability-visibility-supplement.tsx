import { Button, InlineMetadata } from '@rpg/ui'
import type { ReactElement, ReactNode } from 'react'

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

/** Item pair for splicing into a parent `InlineMetadata` (not a nested metadata host). */
export function createAvailabilityVisibilityItems({
  summary,
  onAction,
  compactCount = false,
}: AvailabilityVisibilityItemsProps): ReactElement[] {
  return [
    <InlineMetadata.Item
      key="availability-visibility-count"
      className={compactCount ? 'text-fine-sm' : undefined}
    >
      {summary.countLabel}
    </InlineMetadata.Item>,
    <InlineMetadata.Item key="availability-visibility-action">
      <Button
        type="button"
        variant="text"
        size="xs"
        aria-label={summary.accessibleActionName}
        onClick={onAction}
      >
        {summary.actionLabel}
      </Button>
    </InlineMetadata.Item>,
  ]
}

export function AvailabilityVisibilityItems(props: AvailabilityVisibilityItemsProps): ReactNode {
  return <>{createAvailabilityVisibilityItems(props)}</>
}

export function AvailabilityVisibilitySupplement({
  summary,
  onAction,
  compactCount = false,
}: AvailabilityVisibilityItemsProps) {
  return (
    <InlineMetadata role="supporting" density="compact" wrap={false} align="center">
      <>{createAvailabilityVisibilityItems({ summary, onAction, compactCount })}</>
    </InlineMetadata>
  )
}
