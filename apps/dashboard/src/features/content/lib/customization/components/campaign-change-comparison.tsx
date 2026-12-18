import { useId } from 'react'

import { Card, CardContent, Eyebrow, Text } from '@rpg/ui'

import {
  CUSTOMIZATION_COMPARISON_CAMPAIGN_LABEL,
  CUSTOMIZATION_COMPARISON_SEED_LABEL,
} from '../customization-labels'
import type { DescribedCustomizationComparison } from '../customization.types'

export type CampaignChangeComparisonProps = {
  comparison: DescribedCustomizationComparison
  orderedListComparison?: {
    seedLines: readonly string[]
    campaignLines: readonly string[]
  }
}

function ComparisonValue({
  labelledBy,
  children,
  richClamp,
}: {
  labelledBy: string
  children: string
  richClamp?: boolean
}) {
  const lines = children.split('\n')
  const isNumberedList = lines.length > 1 && lines.every((line) => /^\d+\.\s/.test(line))

  if (isNumberedList) {
    return (
      <Text
        as="ol"
        variant="body-compact"
        aria-labelledby={labelledBy}
        className="m-0 list-decimal pl-4 whitespace-pre-wrap"
      >
        {lines.map((line) => {
          const text = line.replace(/^\d+\.\s*/, '')
          return (
            <li key={line} className="whitespace-pre-wrap">
              {text}
            </li>
          )
        })}
      </Text>
    )
  }

  // Use div, not dd: nested dd inside the outer column dd is HTML-repaired out of the Card.
  return (
    <Text
      as="div"
      variant="body-compact"
      aria-labelledby={labelledBy}
      className={richClamp ? 'line-clamp-4 whitespace-pre-wrap' : 'whitespace-pre-wrap'}
    >
      {children}
    </Text>
  )
}

export function CampaignChangeComparison({
  comparison,
  orderedListComparison,
}: CampaignChangeComparisonProps) {
  const seedHeaderId = useId()
  const campaignHeaderId = useId()

  const seedContent = orderedListComparison
    ? orderedListComparison.seedLines.map((line, index) => `${index + 1}. ${line}`).join('\n')
    : comparison.seedText
  const campaignContent = orderedListComparison
    ? orderedListComparison.campaignLines.map((line, index) => `${index + 1}. ${line}`).join('\n')
    : comparison.campaignText

  const richClamp =
    !orderedListComparison &&
    (comparison.seedText.includes('\n') || comparison.campaignText.includes('\n'))

  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
      <div className="min-w-0 flex flex-col gap-1">
        <Eyebrow as="dt" id={seedHeaderId} size="xs" tone="muted">
          {CUSTOMIZATION_COMPARISON_SEED_LABEL}
        </Eyebrow>
        <dd className="m-0 min-w-0">
          <Card density="compact" tone="subtle" className="min-w-0">
            <CardContent>
              <ComparisonValue labelledBy={seedHeaderId} richClamp={richClamp}>
                {seedContent}
              </ComparisonValue>
            </CardContent>
          </Card>
        </dd>
      </div>
      <div className="min-w-0 flex flex-col gap-1">
        <Eyebrow as="dt" id={campaignHeaderId} size="xs" tone="muted">
          {CUSTOMIZATION_COMPARISON_CAMPAIGN_LABEL}
        </Eyebrow>
        <dd className="m-0 min-w-0">
          <Card density="compact" tone="subtle" className="min-w-0">
            <CardContent>
              <ComparisonValue labelledBy={campaignHeaderId} richClamp={richClamp}>
                {campaignContent}
              </ComparisonValue>
            </CardContent>
          </Card>
        </dd>
      </div>
    </dl>
  )
}
