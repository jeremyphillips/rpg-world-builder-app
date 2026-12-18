import { useId } from 'react'

import { Text } from '@rpg/ui'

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

  return (
    <Text
      as="dd"
      variant="body-compact"
      aria-labelledby={labelledBy}
      className={richClamp ? 'm-0 line-clamp-4 whitespace-pre-wrap' : 'm-0 whitespace-pre-wrap'}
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
    <dl className="grid grid-cols-2 gap-x-4 gap-y-1">
      <div className="min-w-0">
        <Text as="dt" id={seedHeaderId} variant="micro" className="text-muted-foreground">
          {CUSTOMIZATION_COMPARISON_SEED_LABEL}
        </Text>
        <ComparisonValue labelledBy={seedHeaderId} richClamp={richClamp}>
          {seedContent}
        </ComparisonValue>
      </div>
      <div className="min-w-0">
        <Text as="dt" id={campaignHeaderId} variant="micro" className="text-muted-foreground">
          {CUSTOMIZATION_COMPARISON_CAMPAIGN_LABEL}
        </Text>
        <ComparisonValue labelledBy={campaignHeaderId} richClamp={richClamp}>
          {campaignContent}
        </ComparisonValue>
      </div>
    </dl>
  )
}
