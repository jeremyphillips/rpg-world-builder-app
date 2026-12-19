import type { FieldConfig, FormItem } from '@rpg/ui/form'
import { isContainer, resolveFieldConfigPrimaryName } from '@rpg/ui/form'

import { CAMPAIGN_ACCESS_SECTION_LEGEND } from '../campaign-access/campaign-access-labels'

export type CustomizationArrayMeta = {
  label: string
  rowFields: Map<string, FieldConfig>
  rowFieldOrder: string[]
  discriminatorPath?: string
}

export type CustomizationFieldIndex = {
  topLevelFields: Map<string, FieldConfig>
  topLevelFieldOrder: string[]
  arrays: Map<string, CustomizationArrayMeta>
}

/** Visible copy when a form field label cannot be resolved — never use raw paths. */
export const CUSTOMIZATION_FALLBACK_FIELD_LABEL = 'Field'

/** Collection heading when array metadata is missing — pairs with {@link formatUntitledRowTitle}. */
export const CUSTOMIZATION_FALLBACK_COLLECTION_LABEL = 'Item'

function arrayHeadingLabel(item: Extract<FormItem, { kind: 'array' }>): string {
  if ('heading' in item && item.heading?.label) return item.heading.label
  return item.name
}

function registerRowFields(
  meta: CustomizationArrayMeta,
  items: readonly FormItem[],
  prefix: string,
): void {
  for (const item of items) {
    if (!isContainer(item)) {
      const field = item
      const relativePath = prefix
        ? `${prefix}.${resolveFieldConfigPrimaryName(field)}`
        : resolveFieldConfigPrimaryName(field)
      meta.rowFields.set(relativePath, field)
      if (!meta.rowFieldOrder.includes(relativePath)) {
        meta.rowFieldOrder.push(relativePath)
      }
      continue
    }

    if (item.kind === 'array') {
      const nested = prefix ? `${prefix}.${item.name}` : item.name
      if (!Array.isArray(item.fields)) continue
      registerRowFields(meta, item.fields, nested)
      continue
    }

    if (item.kind === 'dependent') {
      registerRowFields(meta, [item.controller], prefix)
      if (!Array.isArray(item.dependents.fields)) continue
      registerRowFields(meta, item.dependents.fields, prefix)
      continue
    }

    if (item.kind === 'display' || item.kind === 'slot') continue

    if (item.kind === 'columns') {
      for (const column of item.columns) {
        if (!Array.isArray(column.fields)) continue
        registerRowFields(meta, column.fields, prefix)
      }
      continue
    }

    if (item.kind === 'group' || item.kind === 'row') {
      if (!Array.isArray(item.fields)) continue
      registerRowFields(meta, item.fields, prefix)
      continue
    }

    if (!Array.isArray(item.fields)) continue
    registerRowFields(meta, item.fields, prefix)
  }
}

function walkItems(
  items: readonly FormItem[],
  pathPrefix: string,
  index: CustomizationFieldIndex,
): void {
  for (const item of items) {
    if (!isContainer(item)) {
      const path = pathPrefix ? `${pathPrefix}.${item.name}` : item.name
      index.topLevelFields.set(path, item)
      if (!index.topLevelFieldOrder.includes(path)) {
        index.topLevelFieldOrder.push(path)
      }
      continue
    }

    if (item.kind === 'array') {
      const arrayPath = pathPrefix ? `${pathPrefix}.${item.name}` : item.name
      const meta: CustomizationArrayMeta = {
        label: arrayHeadingLabel(item),
        rowFields: new Map(),
        rowFieldOrder: [],
        discriminatorPath: item.variant?.discriminatorKey,
      }
      registerRowFields(meta, item.fields, '')
      index.arrays.set(arrayPath, meta)
      continue
    }

    if (item.kind === 'slot' || item.kind === 'display') continue

    if (item.kind === 'dependent') {
      walkItems([item.controller, ...item.dependents.fields], pathPrefix, index)
      continue
    }

    if (item.kind === 'columns') {
      for (const column of item.columns) {
        if (!Array.isArray(column.fields)) continue
        walkItems(column.fields, pathPrefix, index)
      }
      continue
    }

    if (item.kind === 'group' || item.kind === 'row') {
      if (!Array.isArray(item.fields)) continue
      walkItems(item.fields, pathPrefix, index)
      continue
    }

    if (!Array.isArray(item.fields)) continue
    walkItems(item.fields, pathPrefix, index)
  }
}

export function buildCustomizationFieldIndex(items: readonly FormItem[]): CustomizationFieldIndex {
  const index: CustomizationFieldIndex = {
    topLevelFields: new Map(),
    topLevelFieldOrder: [],
    arrays: new Map(),
  }
  walkItems(items, '', index)
  return index
}

export function resolveTopLevelFieldLabel(
  index: CustomizationFieldIndex,
  path: string,
): string | undefined {
  const exact = index.topLevelFields.get(path)
  if (exact) return exact.label
  const parent = path.split('.')[0]
  if (!parent) return undefined
  return index.topLevelFields.get(parent)?.label ?? index.arrays.get(parent)?.label
}

const BODY_ROW_AVAILABLE_FIELD = 'available'

export function isBodyRowAvailabilityFieldPath(relativePath: string): boolean {
  return (
    relativePath === BODY_ROW_AVAILABLE_FIELD ||
    relativePath.endsWith(`.${BODY_ROW_AVAILABLE_FIELD}`)
  )
}

export function resolveRowFieldLabel(
  index: CustomizationFieldIndex,
  collectionPath: string,
  relativePath: string,
): string | undefined {
  const array = index.arrays.get(collectionPath)
  if (!array) return undefined
  return array.rowFields.get(relativePath)?.label
}

export function resolveSafeTopLevelFieldLabel(
  index: CustomizationFieldIndex,
  path: string,
): string {
  return resolveTopLevelFieldLabel(index, path) ?? CUSTOMIZATION_FALLBACK_FIELD_LABEL
}

export function resolveSafeRowFieldLabel(
  index: CustomizationFieldIndex,
  collectionPath: string,
  relativePath: string,
): string {
  if (isBodyRowAvailabilityFieldPath(relativePath)) {
    return CAMPAIGN_ACCESS_SECTION_LEGEND
  }
  return (
    resolveRowFieldLabel(index, collectionPath, relativePath) ?? CUSTOMIZATION_FALLBACK_FIELD_LABEL
  )
}

export function resolveSafeCollectionFieldLabel(
  index: CustomizationFieldIndex,
  collectionPath: string,
): string {
  return (
    index.arrays.get(collectionPath)?.label ??
    resolveTopLevelFieldLabel(index, collectionPath) ??
    CUSTOMIZATION_FALLBACK_COLLECTION_LABEL
  )
}

export function listFieldConfigsForPaths(
  index: CustomizationFieldIndex,
  collectionPath: string | undefined,
  paths: readonly string[],
  includeUnionDiscriminator?: string,
): FieldConfig[] {
  if (collectionPath) {
    const meta = index.arrays.get(collectionPath)
    if (!meta) return []
    const ordered: FieldConfig[] = []
    const pathSet = new Set(paths)
    if (includeUnionDiscriminator && pathSet.has(includeUnionDiscriminator)) {
      const field = meta.rowFields.get(includeUnionDiscriminator)
      if (field) ordered.push(field)
    }
    for (const relativePath of meta.rowFieldOrder) {
      if (includeUnionDiscriminator && relativePath === includeUnionDiscriminator) continue
      if (pathSet.has(relativePath)) {
        const field = meta.rowFields.get(relativePath)
        if (field) ordered.push(field)
      }
    }
    for (const path of paths) {
      if (ordered.some((field) => resolveFieldConfigPrimaryName(field) === path)) continue
      const field = meta.rowFields.get(path)
      if (field) ordered.push(field)
    }
    return ordered
  }

  const ordered: FieldConfig[] = []
  const pathSet = new Set(paths)
  for (const path of index.topLevelFieldOrder) {
    if (pathSet.has(path)) {
      const field = index.topLevelFields.get(path)
      if (field) ordered.push(field)
    }
  }
  for (const path of paths) {
    if (!ordered.some((field) => field.name === path)) {
      const field = index.topLevelFields.get(path)
      if (field) ordered.push(field)
    }
  }
  return ordered
}

/** Flattens every registered field for label lookup by exact path. */
export function flattenCustomizationFieldLabels(
  index: CustomizationFieldIndex,
): Map<string, string> {
  const labels = new Map<string, string>()
  for (const [path, field] of index.topLevelFields) {
    labels.set(path, field.label)
  }
  for (const [arrayPath, meta] of index.arrays) {
    labels.set(arrayPath, meta.label)
    for (const [relativePath, field] of meta.rowFields) {
      labels.set(`${arrayPath}.${relativePath}`, field.label)
      labels.set(relativePath, field.label)
    }
  }
  return labels
}

export function collectFormItemsForIndex(
  fields: readonly FormItem[],
  tabs: readonly { fields: FormItem[] }[] | undefined,
  nameField: FormItem,
): FormItem[] {
  const items: FormItem[] = [nameField, ...fields]
  if (tabs) {
    for (const tab of tabs) {
      items.push(...tab.fields)
    }
  }
  return items
}
