import { Button, InlineMetadata } from '@rpg/ui'
import type { ReactElement } from 'react'

import type { AvailabilityVisibilityItemsProps } from './availability-visibility-items.types'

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
