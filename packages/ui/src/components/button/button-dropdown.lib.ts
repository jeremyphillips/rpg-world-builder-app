import { rankLegacySearchItems } from '../../lib/search-document.lib'
import {
  buildPickerSearchFields,
  mapPickerFieldsToLegacyWeighted,
  resolveIncludeSupportingForDropdown,
} from '../../lib/picker-search.lib'
import type { WeightedSearchField } from '../../lib/search'
import {
  clampHighlightedIndex,
  nextHighlightedIndex,
  resolveSearchKeyAction,
} from '../field/combobox-field/combobox-field.lib'
import type {
  ButtonDropdownGroup,
  ButtonDropdownItem,
  ButtonDropdownLeafItem,
} from './button-dropdown.types'
import { isButtonDropdownFamilyItem } from './button-dropdown.types'

export const BUTTON_DROPDOWN_FAMILY_BACK_ARIA_LABEL = 'Back to all options'

export function buttonDropdownFamilyOptionCountCopy(count: number): string {
  return count === 1 ? '1 option' : `${count} options`
}

export type ButtonDropdownSearchableItem = ButtonDropdownLeafItem & {
  fields: WeightedSearchField[]
}

export type ButtonDropdownLeafDisplayContext = 'drillDown' | 'external'

export function buttonDropdownLeafDisplayName(
  item: ButtonDropdownLeafItem,
  context: ButtonDropdownLeafDisplayContext,
): string {
  if (context === 'drillDown') return item.label
  return item.externalLabel ?? item.label
}

export function buildButtonDropdownSearchFields(
  item: ButtonDropdownLeafItem,
  groupLabelById: ReadonlyMap<string, string>,
): WeightedSearchField[] {
  const groupLabel = item.groupId ? groupLabelById.get(item.groupId) : undefined
  const fields = buildPickerSearchFields({
    label: item.label,
    supportingText: item.metadata,
    searchTerms: item.searchTerms,
    aliases: item.aliases,
    groupLabel,
    includeSupporting: resolveIncludeSupportingForDropdown(item.search),
  })

  return mapPickerFieldsToLegacyWeighted(fields)
}

export function orderButtonDropdownItemsGrouped(
  items: readonly ButtonDropdownLeafItem[],
  groups: readonly ButtonDropdownGroup[],
): ButtonDropdownLeafItem[] {
  const byGroup = new Map<string, ButtonDropdownLeafItem[]>()
  const ungrouped: ButtonDropdownLeafItem[] = []
  const knownGroupIds = new Set(groups.map((group) => group.id))

  for (const item of items) {
    if (item.groupId && knownGroupIds.has(item.groupId)) {
      const list = byGroup.get(item.groupId) ?? []
      list.push(item)
      byGroup.set(item.groupId, list)
      continue
    }
    ungrouped.push(item)
  }

  const ordered: ButtonDropdownLeafItem[] = []
  for (const group of groups) {
    ordered.push(...(byGroup.get(group.id) ?? []))
  }
  ordered.push(...ungrouped)
  return ordered
}

function flattenButtonDropdownLeaves(
  items: readonly ButtonDropdownItem[],
): ButtonDropdownLeafItem[] {
  return items.flatMap((item) => {
    if (isButtonDropdownFamilyItem(item)) {
      return item.children.map((child) => ({ ...child, kind: 'leaf' as const }))
    }
    return [{ ...item, kind: 'leaf' as const }]
  })
}

export function rankButtonDropdownItems(
  items: readonly ButtonDropdownItem[],
  groups: readonly ButtonDropdownGroup[],
  query: string,
): ButtonDropdownLeafItem[] {
  const leaves = flattenButtonDropdownLeaves(items)
  const normalized = query.trim()
  if (!normalized) return orderButtonDropdownItemsGrouped(leaves, groups)

  const groupLabelById = new Map(groups.map((group) => [group.id, group.label]))
  const searchable: ButtonDropdownSearchableItem[] = leaves.map((item) => ({
    ...item,
    fields: buildButtonDropdownSearchFields(item, groupLabelById),
  }))
  return rankLegacySearchItems(searchable, query, 'forgiving')
}

export function isButtonDropdownSearchActive(query: string): boolean {
  return query.trim().length > 0
}

export function selectableButtonDropdownItems(
  items: readonly ButtonDropdownLeafItem[],
): ButtonDropdownLeafItem[] {
  return items.filter((item) => !item.disabled)
}

export { clampHighlightedIndex, nextHighlightedIndex, resolveSearchKeyAction }
