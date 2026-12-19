import type { OverlayChangeSet } from '@rpg/contracts'
import { collectTabPathPrefixes, pathOwnsIssue, type TabValidationTab } from '@rpg/ui/form'

function tabPrefixOwnsIssuePath(prefix: string, issuePath: string): boolean {
  return pathOwnsIssue(prefix, issuePath) || pathOwnsIssue(issuePath, prefix)
}

import type { AnyContentFormDef, ContentFormCtx } from '../forms/registry/content-form-registry'
import { augmentTabsWithHoistedName } from '../forms/shells/layout/content-schema-form-tabs.lib'
import { describeCustomizationEntry } from './describe-customization-entry'
import {
  buildCustomizationFieldIndex,
  collectFormItemsForIndex,
} from './customization-field-index.lib'
import { CUSTOMIZATION_UNOWNED_SECTION_ID, type CustomizationSection } from './customization.types'

const UNOWNED_INVARIANT_TAG = '[customization] unowned overlay entry path'

export function resolveCustomizationOwningSectionId(
  entryPath: string,
  tabs: readonly TabValidationTab[],
  pathOwners: Readonly<Record<string, string>> | undefined,
): string | undefined {
  let bestTabId: string | undefined
  let bestPrefixLength = -1
  let bestTabIndex = Number.POSITIVE_INFINITY

  const explicitOwners = Object.entries(pathOwners ?? {})

  for (let tabIndex = 0; tabIndex < tabs.length; tabIndex++) {
    const tab = tabs[tabIndex]!
    const prefixes = collectTabPathPrefixes(tab)

    for (const prefix of prefixes) {
      if (!tabPrefixOwnsIssuePath(prefix, entryPath)) continue
      if (
        prefix.length > bestPrefixLength ||
        (prefix.length === bestPrefixLength && tabIndex < bestTabIndex)
      ) {
        bestPrefixLength = prefix.length
        bestTabIndex = tabIndex
        bestTabId = tab.id
      }
    }
  }

  for (const [prefix, tabId] of explicitOwners) {
    if (!tabPrefixOwnsIssuePath(prefix, entryPath)) continue
    const ownerIndex = tabs.findIndex((tab) => tab.id === tabId)
    if (
      prefix.length > bestPrefixLength ||
      (prefix.length === bestPrefixLength && ownerIndex < bestTabIndex)
    ) {
      bestPrefixLength = prefix.length
      bestTabIndex = ownerIndex
      bestTabId = tabId
    }
  }

  return bestTabId
}

function entryPathForOwnership(entry: OverlayChangeSet['entries'][number]): string {
  if (entry.unit === 'row') {
    return entry.path
  }
  return entry.path
}

export function resolveCustomizationSections(
  def: Pick<
    AnyContentFormDef,
    'buildFields' | 'buildTabs' | 'nameField' | 'customization' | 'routeKey'
  >,
  ctx: ContentFormCtx,
  changeSet: OverlayChangeSet,
): CustomizationSection[] {
  const rootFields = def.buildFields(ctx)
  const rawTabs = def.buildTabs?.(ctx)
  const fieldIndex = buildCustomizationFieldIndex(
    collectFormItemsForIndex(rootFields, rawTabs, def.nameField(ctx)),
  )
  const pathOwners = def.customization?.pathOwners

  if (!rawTabs) {
    const entries = changeSet.entries.map((entry) =>
      describeCustomizationEntry({
        def,
        ctx,
        entry,
        fieldIndex,
        identityContext: changeSet.identityContext,
      }),
    )
    return entries.length > 0
      ? [
          {
            sectionId: 'entries',
            count: entries.length,
            entries,
          },
        ]
      : []
  }

  const tabs = augmentTabsWithHoistedName(rawTabs, def.nameField(ctx))
  const tabLabels = new Map(tabs.map((tab) => [tab.id, tab.label]))
  const buckets = new Map<string, CustomizationSection['entries']>()
  const unowned: CustomizationSection['entries'] = []

  for (const entry of changeSet.entries) {
    const path = entryPathForOwnership(entry)
    const sectionId = resolveCustomizationOwningSectionId(path, tabs, pathOwners)
    const described = describeCustomizationEntry({
      def,
      ctx,
      entry,
      fieldIndex,
      identityContext: changeSet.identityContext,
    })

    if (!sectionId) {
      console.error(UNOWNED_INVARIANT_TAG, { routeKey: def.routeKey, path })
      unowned.push(described)
      continue
    }

    const bucket = buckets.get(sectionId) ?? []
    bucket.push(described)
    buckets.set(sectionId, bucket)
  }

  const sections: CustomizationSection[] = []
  for (const tab of tabs) {
    const entries = buckets.get(tab.id)
    if (!entries || entries.length === 0) continue
    sections.push({
      sectionId: tab.id,
      title: tabLabels.get(tab.id),
      count: entries.length,
      entries,
    })
  }

  if (unowned.length > 0) {
    sections.push({
      sectionId: CUSTOMIZATION_UNOWNED_SECTION_ID,
      count: unowned.length,
      entries: unowned,
    })
  }

  return sections
}

/** Longest-prefix ownership helper exported for tests (no tab fallback). */
export function customizationPathOwnedByTab(
  entryPath: string,
  tab: TabValidationTab,
  pathOwners: Readonly<Record<string, string>> | undefined,
  tabId: string,
): boolean {
  for (const prefix of collectTabPathPrefixes(tab)) {
    if (tabPrefixOwnsIssuePath(prefix, entryPath)) {
      return pathOwnsIssue(prefix, entryPath) || pathOwnsIssue(entryPath, prefix)
    }
  }
  for (const [prefix, ownerTabId] of Object.entries(pathOwners ?? {})) {
    if (ownerTabId === tabId && tabPrefixOwnsIssuePath(prefix, entryPath)) {
      return true
    }
  }
  return false
}
