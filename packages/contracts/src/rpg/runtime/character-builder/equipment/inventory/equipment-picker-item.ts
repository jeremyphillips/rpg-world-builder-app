import type { Equipment } from '../../../../content/equipment'
import type { EquipmentRecommendation } from '../../../../content/classes/character-creation/equipment-recommendation'
import type { EquipmentPickerBrowseSortContext } from '../picker/equipment-picker-browse-sort-context'
import { compareIntentionalEquipmentRanking } from '../picker/equipment-ranking-policy'
import type { SourcedEquipmentRecommendationEvidence } from '../picker/equipment-recommendation-evidence'
import type { ResolvedEquipmentOption } from '../picker/project-equipment-option-facts'
import type { EquipmentPurchaseAvailability } from './resolve-equipment-purchase-availability'
import type { MagicItemActionState } from '../../resolvers/picker/magic-item-picker-action-rank'
import type { PickerItemStateBase } from '../../resolvers/picker/picker-item-state'

export type { EquipmentPickerBrowseSortContext } from '../picker/equipment-picker-browse-sort-context'
export {
  characterPrefersMartialWeaponBrowseOrder,
  EQUIPMENT_RECOMMENDATION_WEAPON_CATEGORY_RANK,
} from '../picker/equipment-picker-item-weapon-category-rank'

export type EquipmentPickerItemState = PickerItemStateBase & {
  isProficient: boolean
  /**
   * Fits remaining budget and is for sale. Derived from `purchaseAvailability.status === 'available'`.
   * When no budget applies, priced rows stay available.
   */
  isWithinRemainingBudget: boolean
  /** Wealth-aware purchase gate for quantity=1. Remaining budget decides unaffordable. */
  purchaseAvailability: EquipmentPurchaseAvailability
  /**
   * Price is above the stable starting-purse ceiling. Omitted when no ceiling
   * applies. Browse order reads this; remaining budget does not.
   */
  exceedsPurchaseBudgetCeiling?: boolean
  /** Tiered classification; `isRecommended` mirrors essential/strong recommendation tiers. */
  recommendation: EquipmentRecommendation
  /** Contributing evidence, including typed sources. Proficiency rows omit `source`. */
  evidence?: readonly SourcedEquipmentRecommendationEvidence[]
  /** Split requirement, soft recommendation, and option-state facts. */
  resolved?: ResolvedEquipmentOption
  /** Populated in magic-items workflow only. Row action chrome; browse order does not read it. */
  magicItemAction?: MagicItemActionState
}

export type EquipmentPickerItem = {
  equipment: Equipment
  state: EquipmentPickerItemState
}

/**
 * Best-match browse order from resolved equipment facts: requirement match,
 * recommendation strength, specificity and source, then proficiency, the
 * starting-purse ceiling, unmet ability scores, and not-for-sale when the
 * browse context enables it,
 * then canonical kind and name.
 * Selection, remaining budget, and package choice do not reorder rows.
 */
export function compareEquipmentPickerItemsByRecommendation(
  left: EquipmentPickerItem,
  right: EquipmentPickerItem,
  context?: EquipmentPickerBrowseSortContext,
): number {
  return compareIntentionalEquipmentRanking(left, right, context)
}
