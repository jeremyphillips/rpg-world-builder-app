import { Button, InlineMetadata } from '@rpg/ui'

import type { AvailabilityVisibilitySummary } from './availability-visibility-summary.lib'

export function AvailabilityVisibilitySupplement({
  summary,
  onAction,
  compactCount = false,
}: {
  summary: AvailabilityVisibilitySummary
  onAction: () => void
  compactCount?: boolean
}) {
  return (
    <InlineMetadata
      role="supporting"
      density="compact"
      wrap={false}
      align="center"
      className="inline-flex"
    >
      <InlineMetadata.Item className={compactCount ? 'text-fine-sm' : undefined}>
        {summary.countLabel}
      </InlineMetadata.Item>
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
