import type { OverlayChangeCounts } from '@rpg/contracts'
import { Button, Card, CardContent, Text } from '@rpg/ui'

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
      density="comfortable"
      header={{
        title: CUSTOMIZATION_CARD_TITLE,
        description: CUSTOMIZATION_CARD_DESCRIPTION,
      }}
      footer={
        <div className="ml-auto">
          <Button type="button" variant="outline" onClick={onReviewChanges}>
            {CUSTOMIZATION_CARD_REVIEW_ACTION}
          </Button>
        </div>
      }
    >
      {summary ? (
        <CardContent>
          <Text variant="supporting">{summary}</Text>
        </CardContent>
      ) : null}
    </Card>
  )
}
