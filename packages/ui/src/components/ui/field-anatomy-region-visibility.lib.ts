import type { FieldHintPosition } from './field.variants'
import type { FieldLayoutRecommendation } from './field-recommendation.types'

export function resolveFieldHeadingRegionVisible(options: {
  preserveEmptyRegions: boolean
  showVisibleLabel: boolean
  hasLabel: boolean
  hintPosition: FieldHintPosition
  hasHint: boolean
  hasRecommendation: boolean
}): boolean {
  if (options.preserveEmptyRegions) return true
  return (
    options.hasRecommendation ||
    (options.showVisibleLabel && options.hasLabel) ||
    (options.hintPosition === 'below-label' && options.hasHint)
  )
}

export function resolveFieldMessageRegionVisible(options: {
  preserveEmptyRegions: boolean
  showMessageRegion: boolean
  hintPosition: FieldHintPosition
  hasHint: boolean
  hasError: boolean
  hasDerivedMeta: boolean
}): boolean {
  if (!options.showMessageRegion) return false
  if (options.preserveEmptyRegions) return true
  return (
    options.hasDerivedMeta ||
    options.hasError ||
    (options.hintPosition === 'below-control' && options.hasHint)
  )
}

export function resolveFieldLayoutHeadingHasRecommendation(
  recommendation: FieldLayoutRecommendation | null | undefined,
): boolean {
  return Boolean(recommendation)
}
