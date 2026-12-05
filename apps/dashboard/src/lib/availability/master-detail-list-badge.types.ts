import type { BadgeAppearance, BadgeTone } from '@rpg/ui'

/** Rail / list inactive status badge data from {@link resolveAvailabilityBadge}. */
export interface MasterDetailListBadge {
  label: string
  appearance: BadgeAppearance
  tone: BadgeTone
}
