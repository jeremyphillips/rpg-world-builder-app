import type { ReactNode } from 'react'

/** Quick-add text action shared by field and collection recommendations. */
export type FieldRecommendationAction = {
  label: string
  ariaLabel: string
  onClick: () => void
}

/** Inline field recommendation below the hint and above the control. */
export type FieldRecommendation = {
  content: ReactNode
  action: FieldRecommendationAction
}

/** One actionable collection recommendation (rendered as an outline `+ {label}` control). */
export type FieldRecommendationItem = {
  id: string
  label: string
  action: FieldRecommendationAction
  /** Excluded from bulk visibility/count; item control renders disabled when true. */
  disabled?: boolean
}

/** Multiple recommendations above a collection list or empty state. */
export type FieldRecommendationGroup = {
  sourceLabel?: string
  items: readonly FieldRecommendationItem[]
  /** Invoked for eligible items only; visibility gated in {@link resolveFieldRecommendationGroupBulkAction}. */
  bulkAction?: FieldRecommendationAction
}

/** Noninteractive summary above select/chips — never carries quick-add actions. */
export type FieldRecommendationSummary = {
  kind: 'summary'
  text: string
}

/** Field-owned recommendation — inline quick-add, grouped outline actions, or summary copy. */
export type FieldLayoutRecommendation =
  | FieldRecommendation
  | FieldRecommendationGroup
  | FieldRecommendationSummary

export function isFieldRecommendationGroup(
  recommendation: FieldLayoutRecommendation,
): recommendation is FieldRecommendationGroup {
  return 'items' in recommendation
}

export function isFieldRecommendationSummary(
  recommendation: FieldLayoutRecommendation,
): recommendation is FieldRecommendationSummary {
  return 'kind' in recommendation && recommendation.kind === 'summary'
}
