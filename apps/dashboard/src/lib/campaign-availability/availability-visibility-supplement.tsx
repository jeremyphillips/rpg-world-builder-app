import { InlineMetadata } from '@rpg/ui'
import type { ReactNode } from 'react'

import type { AvailabilityVisibilityItemsProps } from './availability-visibility-items.types'
import { createAvailabilityVisibilityItems } from './create-availability-visibility-items'

export type {
  AvailabilityVisibilityItemsSummary,
  AvailabilityVisibilityItemsProps,
} from './availability-visibility-items.types'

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
