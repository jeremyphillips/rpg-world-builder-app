import type { MonsterActionSection } from '../references/monster-action-equipment-references'
import { masterDetailEmptySectionLabel } from '../../../../lib/master-detail/master-detail-constants'
import { getActionEconomySectionLabel, getMonsterTraitSectionLabel } from '@rpg/contracts'

export const MONSTER_TRAITS_HEADING = getMonsterTraitSectionLabel()

export const MONSTER_ACTIONS_HEADING = getActionEconomySectionLabel('action')

export const MONSTER_BONUS_ACTIONS_HEADING = getActionEconomySectionLabel('bonus-action')

export const MONSTER_REACTIONS_HEADING = getActionEconomySectionLabel('reaction')

export const MONSTER_LEGENDARY_ACTIONS_HEADING = 'Legendary Actions'

export const MONSTER_LEGENDARY_USES_LABEL = 'Uses'

export const MONSTER_LEGENDARY_LAIR_USES_LABEL = 'Uses in lair'

export const MONSTER_TURN_LIMIT_LABEL = 'Turn limit'

export const MONSTER_TURN_LIMIT_OPTION_LABEL =
  "Can't take this action again until the start of its next turn"

const MONSTER_ACTION_SECTION_HEADINGS = {
  actions: MONSTER_ACTIONS_HEADING,
  bonusActions: MONSTER_BONUS_ACTIONS_HEADING,
  reactions: MONSTER_REACTIONS_HEADING,
  legendaryActions: MONSTER_LEGENDARY_ACTIONS_HEADING,
} as const satisfies Record<MonsterActionSection, string>

export function monsterActionSectionHeading(section: MonsterActionSection): string {
  return MONSTER_ACTION_SECTION_HEADINGS[section]
}

export function monsterActionSectionEmptyLabel(section: MonsterActionSection): string {
  return masterDetailEmptySectionLabel(monsterActionSectionHeading(section).toLowerCase())
}
