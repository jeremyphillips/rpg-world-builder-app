import type { FieldRecommendationSourceFor } from './choice-recommendation.types'

const SELECT_ROW_RECOMMENDED_LABEL = 'Recommended'

export function formatRecommendationSourceLabel(source: FieldRecommendationSourceFor): string {
  return `Recommended for ${source.label}`
}

export function formatChoiceSummaryDisjunction(labels: readonly string[]): string {
  if (labels.length === 0) return ''
  if (labels.length === 1) return labels[0] ?? ''
  if (typeof Intl !== 'undefined' && 'ListFormat' in Intl) {
    return new Intl.ListFormat(undefined, { type: 'disjunction', style: 'long' }).format([
      ...labels,
    ])
  }
  if (labels.length === 2) return `${labels[0]} or ${labels[1]}`
  return `${labels.slice(0, -1).join(', ')}, or ${labels[labels.length - 1]}`
}

export function formatChoiceRecommendationSummary(args: {
  source: FieldRecommendationSourceFor
  choiceLabels: readonly string[]
  eligibleCount: number
  controlKind: 'select' | 'chips' | 'combobox-add' | 'combobox-annotate'
}): string {
  const sourceText = formatRecommendationSourceLabel(args.source)
  if (args.controlKind === 'select' && args.eligibleCount > 3) {
    return `${args.eligibleCount} choices recommended for ${args.source.label}`
  }
  const choices = formatChoiceSummaryDisjunction(args.choiceLabels)
  return choices ? `${sourceText} — ${choices}` : sourceText
}

export function selectRowRecommendedMarkerLabel(): string {
  return SELECT_ROW_RECOMMENDED_LABEL
}

export function comboboxRowRecommendedAnnotation(source: FieldRecommendationSourceFor): string {
  return formatRecommendationSourceLabel(source)
}
