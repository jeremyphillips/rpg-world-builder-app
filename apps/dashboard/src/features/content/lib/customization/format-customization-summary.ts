import type { OverlayChangeCounts } from '@rpg/contracts'

function pluralize(count: number, singular: string, plural: string): string {
  return count === 1 ? singular : plural
}

/**
 * Builds the card / drawer summary line from overlay change counts.
 * Categories follow the approved order; zero counts are omitted.
 */
export function formatCustomizationSummary(counts: OverlayChangeCounts): string {
  const parts: string[] = []

  if (counts.changedValueCount > 0) {
    parts.push(
      `${counts.changedValueCount} ${pluralize(counts.changedValueCount, 'changed value', 'changed values')}`,
    )
  }
  if (counts.changedItemCount > 0) {
    parts.push(
      `${counts.changedItemCount} ${pluralize(counts.changedItemCount, 'changed item', 'changed items')}`,
    )
  }
  if (counts.reorderedListCount > 0) {
    parts.push(
      `${counts.reorderedListCount} ${pluralize(counts.reorderedListCount, 'reordered list', 'reordered lists')}`,
    )
  }
  if (counts.addedItemCount > 0) {
    parts.push(
      `${counts.addedItemCount} ${pluralize(counts.addedItemCount, 'added item', 'added items')}`,
    )
  }
  if (counts.removedItemCount > 0) {
    parts.push(
      `${counts.removedItemCount} ${pluralize(counts.removedItemCount, 'removed item', 'removed items')}`,
    )
  }

  return parts.join(' · ')
}
