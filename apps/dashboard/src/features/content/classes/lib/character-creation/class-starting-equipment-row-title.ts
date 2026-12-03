import type { MasterDetailRowTitleConfig } from '../../../lib/master-detail/metadata/master-detail-row-title'
import type { StartingEquipmentCaptionFacts } from '../../../lib/master-detail/metadata/master-detail-caption-facts'
import type { StartingEquipmentOptionForm } from './class-starting-equipment-form-fields'
import { wealthGrantMoneyFromForm } from '@/lib/forms/wealth-grant-form-fields'

export function resolveStartingEquipmentCaptionFacts(
  row: unknown,
): StartingEquipmentCaptionFacts | undefined {
  const option = row as StartingEquipmentOptionForm | undefined
  if (!option) return undefined
  return {
    itemCount: option.items?.length ?? 0,
    wealth: wealthGrantMoneyFromForm(option.wealth),
  }
}

export const STARTING_EQUIPMENT_OPTION_ROW_TITLE: MasterDetailRowTitleConfig = {
  contentKey: 'class-starting-equipment-options',
  env: {},
}
