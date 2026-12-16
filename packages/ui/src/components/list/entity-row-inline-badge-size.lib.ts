import type { BadgeSize } from '../status/badge.variants'
import type { GenericCardDensity } from '../card/card.variants'

/** Inline badges on entity/card rows (title accessories, status lane, metadata composition). */
export function resolveEntityRowInlineBadgeSize(
  density: GenericCardDensity = 'comfortable',
): BadgeSize {
  return density === 'spacious' ? 'md' : 'sm'
}
