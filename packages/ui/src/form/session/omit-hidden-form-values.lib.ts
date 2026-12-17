import { collectHiddenFormItemBoundNames } from '../config/form-item-visibility.lib'
import type { FormItem } from '../field-config'
import { hiddenFieldNamesForValues } from '../lifecycle/omit-hidden-schema.lib'
import { cloneFormBaselineValue } from './form-baseline-clone.lib'

function isPlainFormObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' && value !== null && !Array.isArray(value) && !(value instanceof Date)
  )
}

function unsetByPath(target: Record<string, unknown>, path: string): void {
  const segments = path.split('.')
  let cursor: unknown = target

  for (let index = 0; index < segments.length - 1; index++) {
    const segment = segments[index]!
    const nextIsIndex = /^\d+$/.test(segments[index + 1] ?? '')
    if (Array.isArray(cursor)) {
      cursor = cursor[Number(segment)]
    } else if (isPlainFormObject(cursor)) {
      cursor = cursor[segment]
    } else {
      return
    }
    if (cursor === undefined || cursor === null) return
    void nextIsIndex
  }

  const last = segments.at(-1)!
  if (Array.isArray(cursor)) {
    delete cursor[Number(last)]
    return
  }
  if (isPlainFormObject(cursor)) {
    delete cursor[last]
  }
}

/** Hidden bound paths for participating-value omission — aligned with resolver omission plus container gating. */
export function resolveParticipatingHiddenFormPaths(
  items: readonly FormItem[],
  values: Record<string, unknown>,
): string[] {
  const resolverHidden = hiddenFieldNamesForValues([...items], values)
  const containerHidden = collectHiddenFormItemBoundNames(items, values)
  return [...new Set([...resolverHidden, ...containerHidden])]
}

export function omitHiddenFormPaths<T>(document: T, hiddenPaths: readonly string[]): T {
  if (hiddenPaths.length === 0) return document
  const clone = cloneFormBaselineValue(document) as Record<string, unknown>
  for (const path of hiddenPaths) {
    unsetByPath(clone, path)
  }
  return clone as T
}

export function omitHiddenFormPathsForItems<T>(
  document: T,
  items: readonly FormItem[] | undefined,
  values: Record<string, unknown>,
): T {
  if (!items?.length) return document
  return omitHiddenFormPaths(document, resolveParticipatingHiddenFormPaths(items, values))
}
