import type { SpellCastingTime } from '../../vocab/spell/casting-time'
import { ACTION_ECONOMY_IDS, type ActionEconomyId } from '../../vocab/action-economy'
import type { MonsterActionSection } from '../monster/sections/action-sections'

export const MONSTER_SECTION_ECONOMY = {
  actions: 'action',
  bonusActions: 'bonus-action',
  reactions: 'reaction',
} as const satisfies Record<'actions' | 'bonusActions' | 'reactions', ActionEconomyId>

export type MonsterActionSectionId = keyof typeof MONSTER_SECTION_ECONOMY

/** Turn-section spell rows invoke spells under this economy (legendary uses action). */
export const MONSTER_SECTION_INVOCATION_ECONOMY: Record<MonsterActionSection, ActionEconomyId> = {
  actions: MONSTER_SECTION_ECONOMY.actions,
  bonusActions: MONSTER_SECTION_ECONOMY.bonusActions,
  reactions: MONSTER_SECTION_ECONOMY.reactions,
  legendaryActions: 'action',
}

/** Whether a spell's normal casting time can be started by this invoking economy. */
export function isSpellCastingTimeCompatibleWithEconomy(
  castingTime: SpellCastingTime,
  economy: ActionEconomyId | undefined,
): boolean {
  if (economy === undefined || !ACTION_ECONOMY_IDS.includes(economy)) {
    return false
  }
  const unit = castingTime.normal.unit
  if (economy === 'action') return unit === 'action' || unit === 'minute' || unit === 'hour'
  if (economy === 'bonus-action') return unit === 'bonus-action'
  return unit === 'reaction'
}
