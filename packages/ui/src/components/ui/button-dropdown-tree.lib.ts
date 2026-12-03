import { rankLegacySearchItems } from '../../lib/search-document.lib'
import {
  buildPickerSearchFields,
  mapPickerFieldsToLegacyWeighted,
} from '../../lib/picker-search.lib'
import type { WeightedSearchField } from '../../lib/search'
import type {
  ButtonDropdownFamilyItem,
  ButtonDropdownGroup,
  ButtonDropdownItem,
  ButtonDropdownLeafItem,
} from './button-dropdown.types'
import { isButtonDropdownFamilyItem } from './button-dropdown.types'
import {
  buildButtonDropdownSearchFields,
  orderButtonDropdownItemsGrouped,
} from './button-dropdown.lib'

export type ButtonDropdownFamilyView = {
  familyNavId: string
  familyLabel: string
}

export type ButtonDropdownVisibleItem = ButtonDropdownLeafItem | ButtonDropdownFamilyItem

function normalizeQuery(query: string): string {
  return query.trim().toLowerCase()
}

function leafFamilies(
  items: readonly ButtonDropdownItem[],
): Array<{ family: ButtonDropdownFamilyItem; leaf: ButtonDropdownLeafItem }> {
  const pairs: Array<{ family: ButtonDropdownFamilyItem; leaf: ButtonDropdownLeafItem }> = []
  for (const item of items) {
    if (!isButtonDropdownFamilyItem(item)) continue
    for (const child of item.children) {
      pairs.push({ family: item, leaf: { ...child, kind: 'leaf' } })
    }
  }
  return pairs
}

function exactPresetMatches(
  pairs: Array<{ family: ButtonDropdownFamilyItem; leaf: ButtonDropdownLeafItem }>,
  query: string,
): ButtonDropdownLeafItem[] | undefined {
  const normalized = normalizeQuery(query)
  if (!normalized) return undefined
  const matches = pairs.filter(({ leaf }) => leaf.label.trim().toLowerCase() === normalized)
  if (matches.length !== 1) return undefined
  const only = matches[0]!
  return [{ ...only.leaf }]
}

function promoteExactChildLabel(
  leaves: ButtonDropdownLeafItem[],
  query: string,
): ButtonDropdownLeafItem[] {
  const normalized = normalizeQuery(query)
  if (!normalized) return leaves
  const matchIndex = leaves.findIndex((leaf) => leaf.label.trim().toLowerCase() === normalized)
  if (matchIndex <= 0) return leaves
  const reordered = [...leaves]
  const [match] = reordered.splice(matchIndex, 1)
  reordered.unshift(match!)
  return reordered
}

function exactFamilyLabelMatches(
  pairs: Array<{ family: ButtonDropdownFamilyItem; leaf: ButtonDropdownLeafItem }>,
  query: string,
): ButtonDropdownLeafItem[] | undefined {
  const normalized = normalizeQuery(query)
  if (!normalized) return undefined
  const matchingFamilyIds = new Set(
    pairs
      .filter(({ family }) => family.label.trim().toLowerCase() === normalized)
      .map(({ family }) => family.id),
  )
  if (matchingFamilyIds.size === 0) return undefined
  const leaves = pairs
    .filter(({ family }) => matchingFamilyIds.has(family.id))
    .map(({ family, leaf }) => ({
      ...leaf,
      groupId: `family-search:${family.id}`,
      searchFamilyLabel: family.label,
    }))
  return promoteExactChildLabel(leaves, query)
}

function rankSearchLeaves(
  leaves: readonly ButtonDropdownLeafItem[],
  groups: readonly ButtonDropdownGroup[],
  query: string,
): ButtonDropdownLeafItem[] {
  const groupLabelById = new Map(groups.map((group) => [group.id, group.label]))
  const searchable = leaves.map((item) => ({
    ...item,
    fields: buildButtonDropdownSearchFields(item, groupLabelById) as WeightedSearchField[],
  }))
  return rankLegacySearchItems(searchable, query, 'forgiving')
}

function searchProjectedLeaves(
  items: readonly ButtonDropdownItem[],
  groups: readonly ButtonDropdownGroup[],
  query: string,
): ButtonDropdownLeafItem[] {
  const pairs = leafFamilies(items)
  const flatLeaves: ButtonDropdownLeafItem[] = [
    ...items.filter((item): item is ButtonDropdownLeafItem => !isButtonDropdownFamilyItem(item)),
    ...pairs.map(({ leaf }) => ({ ...leaf })),
  ]

  const familyExact = exactFamilyLabelMatches(pairs, query)
  if (familyExact) return familyExact

  const exact = exactPresetMatches(pairs, query)
  if (exact) return exact

  return rankSearchLeaves(flatLeaves, groups, query)
}

export function browseRootItems(items: readonly ButtonDropdownItem[]): ButtonDropdownVisibleItem[] {
  return items.map((item) =>
    isButtonDropdownFamilyItem(item) ? item : { ...item, kind: 'leaf' as const },
  )
}

export function browseFamilyChildren(
  items: readonly ButtonDropdownItem[],
  familyNavId: string,
): ButtonDropdownLeafItem[] | undefined {
  const family = items.find(
    (item): item is ButtonDropdownFamilyItem =>
      isButtonDropdownFamilyItem(item) && item.id === familyNavId,
  )
  if (!family) return undefined
  return family.children.map((child) => ({ ...child, kind: 'leaf' as const }))
}

export function resolveFamilyViewMeta(
  items: readonly ButtonDropdownItem[],
  familyNavId: string,
): ButtonDropdownFamilyView | undefined {
  const family = items.find(
    (item): item is ButtonDropdownFamilyItem =>
      isButtonDropdownFamilyItem(item) && item.id === familyNavId,
  )
  if (!family) return undefined
  return { familyNavId: family.id, familyLabel: family.label }
}

export function resolveButtonDropdownDisplayItems(input: {
  items: readonly ButtonDropdownItem[]
  groups: readonly ButtonDropdownGroup[]
  query: string
  familyNavId: string | undefined
  searchActive: boolean
}): {
  displayItems: ButtonDropdownVisibleItem[]
  searchGroupedByFamily: boolean
} {
  if (!input.searchActive) {
    if (input.familyNavId) {
      const children = browseFamilyChildren(input.items, input.familyNavId) ?? []
      return { displayItems: children, searchGroupedByFamily: false }
    }
    return { displayItems: browseRootItems(input.items), searchGroupedByFamily: false }
  }

  if (input.familyNavId) {
    const children = browseFamilyChildren(input.items, input.familyNavId) ?? []
    return {
      displayItems: rankSearchLeaves(children, input.groups, input.query),
      searchGroupedByFamily: false,
    }
  }

  const projected = searchProjectedLeaves(input.items, input.groups, input.query)
  const hasFamilyGrouping = projected.some((leaf) => leaf.groupId?.startsWith('family-search:'))
  if (hasFamilyGrouping) {
    return { displayItems: projected, searchGroupedByFamily: true }
  }
  return { displayItems: projected, searchGroupedByFamily: false }
}

export function groupHeadingsForSearchFamilies(
  leaves: readonly ButtonDropdownLeafItem[],
): Array<{ group: ButtonDropdownGroup; items: ButtonDropdownLeafItem[] }> {
  const byFamily = new Map<string, ButtonDropdownLeafItem[]>()
  const familyLabels = new Map<string, string>()
  for (const leaf of leaves) {
    const groupId = leaf.groupId ?? '__ungrouped'
    const list = byFamily.get(groupId) ?? []
    list.push(leaf)
    byFamily.set(groupId, list)
    if (leaf.searchFamilyLabel) familyLabels.set(groupId, leaf.searchFamilyLabel)
  }
  return [...byFamily.entries()]
    .sort(([left], [right]) => {
      const leftLabel = familyLabels.get(left) ?? left
      const rightLabel = familyLabels.get(right) ?? right
      return leftLabel.localeCompare(rightLabel)
    })
    .map(([groupId, sectionItems]) => ({
      group: {
        id: groupId,
        label: familyLabels.get(groupId) ?? groupId,
      },
      items: sectionItems,
    }))
}

export function orderFlatLeavesForGroups(
  leaves: readonly ButtonDropdownLeafItem[],
  groups: readonly ButtonDropdownGroup[],
): ButtonDropdownLeafItem[] {
  return orderButtonDropdownItemsGrouped(leaves, groups)
}

export function orderBrowseRootItems(
  items: readonly ButtonDropdownItem[],
  groups: readonly ButtonDropdownGroup[],
): ButtonDropdownItem[] {
  const knownGroupIds = new Set(groups.map((group) => group.id))
  const byGroup = new Map<string, ButtonDropdownItem[]>()
  const ungrouped: ButtonDropdownItem[] = []
  for (const item of items) {
    if (item.groupId && knownGroupIds.has(item.groupId)) {
      const list = byGroup.get(item.groupId) ?? []
      list.push(item)
      byGroup.set(item.groupId, list)
      continue
    }
    ungrouped.push(item)
  }
  const ordered: ButtonDropdownItem[] = []
  for (const group of groups) {
    ordered.push(...(byGroup.get(group.id) ?? []))
  }
  ordered.push(...ungrouped)
  return ordered
}

export function familyNavIdForFamily(familyId: string): string {
  return `family-nav:${familyId}`
}

export function buildFamilySearchFields(
  family: ButtonDropdownFamilyItem,
  groupLabelById: ReadonlyMap<string, string>,
): WeightedSearchField[] {
  const groupLabel = family.groupId ? groupLabelById.get(family.groupId) : undefined
  const fields = buildPickerSearchFields({
    label: family.label,
    supportingText: undefined,
    searchTerms: [],
    aliases: [],
    groupLabel,
    includeSupporting: false,
  })
  return mapPickerFieldsToLegacyWeighted(fields)
}
