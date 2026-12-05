import type { ButtonDropdownGroup, ButtonDropdownItem, FieldNoun } from '@rpg/ui'

import type { AcquisitionMenuDescriptor } from '../../../lib/acquisition/acquisition.types'
import { toAcquisitionDropdownItems } from '../../../lib/acquisition/to-acquisition-dropdown-item'
import { masterDetailItemFieldNoun } from '../../../lib/master-detail/master-detail-constants'
import type { MasterDetailItemNounTerm } from '../../../lib/master-detail/master-detail-item-noun'

/** List-panel presentation shape — produced only by {@link adaptMasterDetailAcquisition}. */
export type MasterDetailAcquisitionPresentation = {
  label: string
  groups: readonly ButtonDropdownGroup[]
  items: readonly ButtonDropdownItem[]
  onSelectItem: (id: string) => void
  supportingWrap: boolean
  searchNoun: FieldNoun
}

function visibleAcquisitionGroups(
  groups: AcquisitionMenuDescriptor['groups'],
  items: readonly ButtonDropdownItem[],
): ButtonDropdownGroup[] {
  return groups.filter((group) => items.some((item) => item.groupId === group.id))
}

export function adaptMasterDetailAcquisition(
  descriptor: AcquisitionMenuDescriptor,
  itemNoun: MasterDetailItemNounTerm,
  onSelectItem: (id: string) => void,
): MasterDetailAcquisitionPresentation {
  const items = toAcquisitionDropdownItems(descriptor.options)
  return {
    label: descriptor.label,
    groups: visibleAcquisitionGroups(descriptor.groups, items),
    items,
    onSelectItem,
    supportingWrap: true,
    searchNoun: masterDetailItemFieldNoun(itemNoun),
  }
}
