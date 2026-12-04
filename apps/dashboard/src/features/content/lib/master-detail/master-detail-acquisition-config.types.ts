import type { ButtonDropdownGroup, ButtonDropdownItem, FieldNoun } from '@rpg/ui'

/** Domain-built acquisition menu payload; assembled into list-panel UI at editor boundaries. */
export type MasterDetailAcquisitionConfig = {
  label: string
  groups: readonly ButtonDropdownGroup[]
  items: readonly ButtonDropdownItem[]
  onSelectItem: (id: string) => void
  supportingWrap?: boolean
  searchNoun?: FieldNoun
}
