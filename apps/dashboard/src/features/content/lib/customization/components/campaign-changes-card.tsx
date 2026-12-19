import type { OverlayChangeCounts } from '@rpg/contracts'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  SelectionOptionCardHeaderAction,
  Text,
} from '@rpg/ui'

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
    <Card density="compact">
      <CardHeader>
        <div className="flex w-full min-w-0 items-center gap-2">
          <CardTitle className="min-w-0 flex-1 truncate">{CUSTOMIZATION_CARD_TITLE}</CardTitle>
          <SelectionOptionCardHeaderAction
            label={CUSTOMIZATION_CARD_REVIEW_ACTION}
            density="compact"
            onClick={() => onReviewChanges?.()}
          />
        </div>
        <CardDescription>{CUSTOMIZATION_CARD_DESCRIPTION}</CardDescription>
      </CardHeader>
      {summary ? (
        <CardContent>
          <Text variant="caption">{summary}</Text>
        </CardContent>
      ) : null}
    </Card>
  )
}
