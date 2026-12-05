import {
  getContentTypeItemLabel,
  getContentTypeMidSentenceLabel,
} from '@/features/content/lib/content-type-labels'

export const MONSTER_EQUIP_TOGGLE_EQUIP_LABEL = 'Equip'
export const MONSTER_EQUIP_TOGGLE_UNEQUIP_LABEL = 'Unequip'

export function formatMonsterEquipmentEquippedAriaLabel(displayName: string): string {
  return `Equipped: ${displayName}`
}

export function monsterEquipmentSectionLabel(): string {
  return getContentTypeItemLabel('equipment')
}

export const MONSTER_EQUIPMENT_EMPTY_MESSAGE = 'No equipment added yet.'

export const MONSTER_EQUIPMENT_PROFICIENCY_RECOMMENDATIONS_SOURCE =
  'Weapons from selected proficiencies'

export const MONSTER_EQUIPMENT_RECOMMENDATION_ADD_LABEL = '+ Add'

export function formatMonsterEquipmentBulkAddAriaLabel(count: number): string {
  return `Add all ${count} recommended weapons`
}

export const MONSTER_EQUIPMENT_REMOVAL_FALLBACK_NAME = getContentTypeMidSentenceLabel('equipment')

export const MONSTER_REMOVE_EQUIPMENT_CONFIRM_LABEL = `Remove ${getContentTypeMidSentenceLabel('equipment')}`

export const MONSTER_ARMOR_SLOT_REPLACEMENT_SCOPE = 'This replaces every piece in the slot.'
