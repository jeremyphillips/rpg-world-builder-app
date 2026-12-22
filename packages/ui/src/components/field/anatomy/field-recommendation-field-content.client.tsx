'use client'

import { cn } from '../../../lib/utils'
import {
  FieldRecommendationGroupView,
  FieldRecommendationInline,
} from './field-recommendation.client'
import type { FieldLayoutRecommendation } from './field-recommendation.types'
import {
  isFieldRecommendationGroup,
  isFieldRecommendationSummary,
} from './field-recommendation.types'
import {
  fieldRecommendationRowClasses,
  fieldRecommendationSupportingTextClasses,
} from './field.variants'

export function FieldRecommendationFieldContent({
  recommendation,
  className,
  summaryId,
}: {
  recommendation: FieldLayoutRecommendation
  className?: string
  summaryId?: string
}) {
  if (isFieldRecommendationSummary(recommendation)) {
    return (
      <div className={cn(fieldRecommendationRowClasses, className)} data-field-recommendation="">
        <span
          id={summaryId}
          className={fieldRecommendationSupportingTextClasses}
          data-field-recommendation-summary=""
        >
          {recommendation.text}
        </span>
      </div>
    )
  }

  if (isFieldRecommendationGroup(recommendation)) {
    return (
      <div className={cn(fieldRecommendationRowClasses, className)}>
        <FieldRecommendationGroupView group={recommendation} placement="field" />
      </div>
    )
  }

  return <FieldRecommendationInline recommendation={recommendation} className={className} />
}
