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
  /** Non-empty inline validation copy (invalid chrome alone is not sufficient). */
  hasErrorMessage: boolean
  hasDerivedMeta: boolean
  /** Stability reservation — message track mounts even when meta rows are empty. */
  reserveDerivedMetaSpace?: boolean
}): boolean {
  if (!options.showMessageRegion) return false
  if (options.preserveEmptyRegions) return true
  const belowControlHint = options.hintPosition === 'below-control' && options.hasHint
  return (
    options.hasDerivedMeta ||
    Boolean(options.reserveDerivedMetaSpace) ||
    options.hasErrorMessage ||
    belowControlHint
  )
}

export function resolveFieldLayoutHeadingHasRecommendation(
  recommendation: FieldLayoutRecommendation | null | undefined,
): boolean {
  return Boolean(recommendation)
}
