import { Button, InlineMetadata } from '@rpg/ui'

import type { AvailabilityVisibilitySummary } from './availability-visibility-summary.lib'

export function AvailabilityVisibilitySupplement({
  summary,
  onAction,
}: {
  summary: AvailabilityVisibilitySummary
  onAction: () => void
}) {
  return (
    <InlineMetadata
      role="supporting"
      density="compact"
      wrap={false}
      align="center"
      className="inline-flex"
    >
      <InlineMetadata.Item>{summary.countLabel}</InlineMetadata.Item>
      <InlineMetadata.Item>
        <Button
          type="button"
          variant="text"
          size="xs"
          aria-label={summary.accessibleActionName}
          onClick={onAction}
        >
          {summary.actionLabel}
        </Button>
      </InlineMetadata.Item>
    </InlineMetadata>
  )
}
