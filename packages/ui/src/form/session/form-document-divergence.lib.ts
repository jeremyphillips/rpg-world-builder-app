import type { FormItem } from '../field-config'
import { cloneFormBaselineValue } from './form-baseline-clone.lib'
import { areFormValuesEqual } from './form-values-equal.lib'
import { omitHiddenFormPathsForItems } from './omit-hidden-form-values.lib'

function asFormRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

export function readFormValuePath(document: unknown, path: string): unknown {
  const segments = path.split('.')
  let cursor: unknown = document
  for (const segment of segments) {
    if (Array.isArray(cursor)) {
      cursor = cursor[Number(segment)]
      continue
    }
    if (typeof cursor !== 'object' || cursor === null) return undefined
    cursor = (cursor as Record<string, unknown>)[segment]
  }
  return cursor
}

function ensureMutableFormObjectNode(current: unknown): Record<string, unknown> {
  if (typeof current === 'object' && current !== null && !Array.isArray(current)) {
    return current as Record<string, unknown>
  }
  return {}
}

/** Immutable clone of a baseline document with one dot-path value replaced. */
export function writeFormValuePath(document: unknown, path: string, value: unknown): unknown {
  const clone = cloneFormBaselineValue(asFormRecord(document)) as Record<string, unknown>
  const segments = path.split('.').filter(Boolean)
  if (segments.length === 0) return clone

  let cursor: Record<string, unknown> | unknown[] = clone
  for (let index = 0; index < segments.length - 1; index++) {
    const segment = segments[index]!
    if (Array.isArray(cursor)) {
      const rowIndex = Number(segment)
      const existing: unknown = cursor[rowIndex]
      const nextObject = ensureMutableFormObjectNode(existing)
      if (existing !== nextObject) cursor[rowIndex] = nextObject
      cursor = nextObject
      continue
    }

    const record = cursor as Record<string, unknown>
    const next: unknown = record[segment]
    if (Array.isArray(next)) {
      cursor = next
      continue
    }
    if (typeof next === 'object' && next !== null) {
      cursor = next as Record<string, unknown>
      continue
    }

    const upcoming = segments[index + 1]
    const child: unknown[] | Record<string, unknown> =
      upcoming !== undefined && /^\d+$/.test(upcoming) ? [] : {}
    record[segment] = child
    cursor = child
  }

  const leaf = segments[segments.length - 1]!
  if (Array.isArray(cursor)) {
    cursor[Number(leaf)] = value
  } else {
    cursor[leaf] = value
  }
  return clone
}

/** True when participating current values differ from the session baseline document. */
export function isFormDocumentDiverged(
  baseline: unknown,
  current: unknown,
  items?: readonly FormItem[],
): boolean {
  const baselineRecord = asFormRecord(baseline)
  const currentRecord = asFormRecord(current)
  const participatingBaseline = omitHiddenFormPathsForItems(baseline, items, baselineRecord)
  const participatingCurrent = omitHiddenFormPathsForItems(current, items, currentRecord)
  return !areFormValuesEqual(participatingBaseline, participatingCurrent)
}

export function isFormSubtreeDiverged(baseline: unknown, current: unknown, path: string): boolean {
  return !areFormValuesEqual(readFormValuePath(baseline, path), readFormValuePath(current, path))
}
