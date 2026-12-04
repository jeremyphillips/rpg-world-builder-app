import type { Equipment } from './body'
import type { Money } from '../../primitives/money'

/** Returns true when equipment has a stored market price suitable for purchase flows. */
export function canPurchaseEquipment<T extends Pick<Equipment, 'cost'>>(
  equipment: T,
): equipment is T & { cost: Money } {
  return equipment.cost != null
}
