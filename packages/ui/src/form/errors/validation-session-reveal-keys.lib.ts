import { resolveArrayItemCollapseKey } from '../config/array/array-item-collapse.lib'
import type { FormItem } from '../field-config'
import type { ArraySectionMeta } from './resolve-field-order'
import { collectArraySections } from './resolve-field-order'

export type ParsedArrayCellRevealKey = {
  fullName: string
  itemKey: string
  leaf: string
}

function getValueAtPath(values: Record<string, unknown>, path: string): unknown {
  const segments = path.split('.')
  let current: unknown = values
  for (const segment of segments) {
    if (current === null || typeof current !== 'object') return undefined
    if (Array.isArray(current)) {
      const index = Number(segment)
      if (!Number.isInteger(index)) return undefined
      current = current[index]
      continue
    }
    current = (current as Record<string, unknown>)[segment]
  }
  return current
}

function findArraySectionForRevealKey(
  key: string,
  sections: readonly ArraySectionMeta[],
): ParsedArrayCellRevealKey | undefined {
  const ordered = [...sections].sort((left, right) => right.fullName.length - left.fullName.length)
  for (const section of ordered) {
    const prefix = `${section.fullName}:`
    if (!key.startsWith(prefix)) continue
    const rest = key.slice(prefix.length)
    if (rest.length === 0) continue
    const colon = rest.indexOf(':')
    if (colon === -1) {
      return { fullName: section.fullName, itemKey: rest, leaf: '' }
    }
    return {
      fullName: section.fullName,
      itemKey: rest.slice(0, colon),
      leaf: rest.slice(colon + 1),
    }
  }
  return undefined
}

/** Whether a reveal-set entry uses array row identity instead of a live index path. */
export function parseArrayCellRevealKey(
  key: string,
  sections: readonly ArraySectionMeta[],
): ParsedArrayCellRevealKey | undefined {
  if (!key.includes(':')) return undefined
  return findArraySectionForRevealKey(key, sections)
}

function resolveLiveIndexForItemKey(
  fullName: string,
  itemKey: string,
  formValues: Record<string, unknown>,
  collapseKeyField: string,
): number | undefined {
  const arrayValue = getValueAtPath(formValues, fullName)
  if (!Array.isArray(arrayValue)) return undefined
  for (let index = 0; index < arrayValue.length; index += 1) {
    const entry = arrayValue[index]
    const itemValues =
      typeof entry === 'object' && entry !== null ? (entry as Record<string, unknown>) : {}
    const resolved = resolveArrayItemCollapseKey(itemValues, index, collapseKeyField)
    if (resolved === itemKey) return index
  }
  return undefined
}

/** Maps a stable array-cell reveal key to the current indexed field path, if the row still exists. */
export function resolveArrayCellRevealKeyToLivePath(
  key: string,
  sections: readonly ArraySectionMeta[],
  formValues: Record<string, unknown>,
): string | undefined {
  const parsed = parseArrayCellRevealKey(key, sections)
  if (!parsed) return undefined
  const section = sections.find((entry) => entry.fullName === parsed.fullName)
  const collapseKeyField = section?.config.item?.collapseKey ?? 'id'
  const index = resolveLiveIndexForItemKey(
    parsed.fullName,
    parsed.itemKey,
    formValues,
    collapseKeyField,
  )
  if (index === undefined) return undefined
  const prefix = `${parsed.fullName}.${index}`
  return parsed.leaf.length > 0 ? `${prefix}.${parsed.leaf}` : prefix
}

/** Encodes an array cell path using row collapse identity; scalars pass through unchanged. */
export function encodeFieldPathAsRevealKey(
  fieldPath: string,
  sections: readonly ArraySectionMeta[],
  formValues: Record<string, unknown>,
): string {
  const segments = fieldPath.split('.')
  for (let index = 0; index < segments.length - 1; index += 1) {
    const next = segments[index + 1]
    if (next === undefined || !/^\d+$/.test(next)) continue
    const fullName = segments.slice(0, index + 1).join('.')
    const section = sections.find((entry) => entry.fullName === fullName)
    if (!section) continue
    const itemIndex = Number(next)
    const itemValues = getValueAtPath(formValues, `${fullName}.${itemIndex}`)
    const record =
      typeof itemValues === 'object' && itemValues !== null
        ? (itemValues as Record<string, unknown>)
        : {}
    const itemKey = resolveArrayItemCollapseKey(
      record,
      itemIndex,
      section.config.item?.collapseKey ?? 'id',
    )
    const leaf = segments.slice(index + 2).join('.')
    return leaf.length > 0 ? `${fullName}:${itemKey}:${leaf}` : `${fullName}:${itemKey}`
  }
  return fieldPath
}

export function normalizeFieldPathsAsRevealKeys(
  paths: readonly string[],
  fields: readonly FormItem[],
  formValues: Record<string, unknown>,
): string[] {
  const sections = collectArraySections([...fields], formValues)
  return paths.map((path) => encodeFieldPathAsRevealKey(path, sections, formValues))
}

/** Re-keys indexed array reveal entries to stable identity and drops legacy index paths after reorder. */
export function reconcileValidationSessionRevealKeysAfterArrayIdentityChange(
  revealedPaths: ReadonlySet<string>,
  fields: readonly FormItem[],
  priorValues: Record<string, unknown>,
  nextValues: Record<string, unknown>,
): Set<string> {
  const priorSections = collectArraySections([...fields], priorValues)
  const nextSections = collectArraySections([...fields], nextValues)
  const next = new Set<string>()

  for (const key of revealedPaths) {
    if (parseArrayCellRevealKey(key, nextSections)) {
      next.add(key)
      continue
    }
    const stableFromPrior = encodeFieldPathAsRevealKey(key, priorSections, priorValues)
    if (stableFromPrior !== key) {
      next.add(stableFromPrior)
      continue
    }
    if (encodeFieldPathAsRevealKey(key, nextSections, nextValues) !== key) continue
    next.add(key)
  }

  return next
}

/** Adds live indexed paths for stable array reveal keys so presentation can use prefix matching. */
export function expandRevealKeysToLivePaths(
  revealedPaths: ReadonlySet<string>,
  fields: readonly FormItem[],
  formValues: Record<string, unknown>,
): ReadonlySet<string> {
  const sections = collectArraySections([...fields], formValues)
  const next = new Set<string>()
  for (const key of revealedPaths) {
    const live = resolveArrayCellRevealKeyToLivePath(key, sections, formValues)
    if (live) {
      next.add(live)
      continue
    }
    if (parseArrayCellRevealKey(key, sections)) continue
    // Indexed array paths are not stable across reorder — stable `full:id:leaf` keys own projection.
    if (encodeFieldPathAsRevealKey(key, sections, formValues) !== key) continue
    next.add(key)
  }
  return next
}
