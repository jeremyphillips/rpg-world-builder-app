import { getContentTypeItemLabel } from '@/features/content/lib/content-type-labels'
import { MONSTER_REACTIONS_HEADING } from '../../actions/list/monster-action-list-labels'

export function monsterAddWeaponShortcut(): string {
  return `Add a weapon to ${getContentTypeItemLabel('equipment')}`
}

export function formatAddedEquipmentNotice(name: string): string {
  return `${name} was added to ${getContentTypeItemLabel('equipment')}.`
}

export function formatDropTriggerBody(): string {
  return `Moving this reaction out of ${MONSTER_REACTIONS_HEADING} drops its trigger.`
}
export const MONSTER_DROP_TRIGGER_CONFIRM = 'Move and drop trigger'
