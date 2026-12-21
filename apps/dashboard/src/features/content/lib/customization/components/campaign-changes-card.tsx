import type { OverlayChangeCounts } from '@rpg/contracts'
import { Card, Text } from '@rpg/ui'

import { formatCustomizationSummary } from '../format-customization-summary'
import {
  CUSTOMIZATION_CARD_DESCRIPTION,
  CUSTOMIZATION_CARD_REVIEW_ACTION,
  CUSTOMIZATION_CARD_TITLE,
} from '../customization-labels'

export type CampaignChangesCardProps = {
  counts: OverlayChangeCounts
  onReviewChanges?: () => void
}

export function CampaignChangesCard({ counts, onReviewChanges }: CampaignChangesCardProps) {
  const summary = formatCustomizationSummary(counts)

  return (
    <Card
      density="compact"
      header={{
        title: CUSTOMIZATION_CARD_TITLE,
        description: CUSTOMIZATION_CARD_DESCRIPTION,
        ...(onReviewChanges
          ? {
              action: {
                label: CUSTOMIZATION_CARD_REVIEW_ACTION,
                onClick: () => onReviewChanges(),
              },
            }
          : {}),
      }}
    >
      {summary ? <Text variant="caption">{summary}</Text> : null}
    </Card>
  )
}
