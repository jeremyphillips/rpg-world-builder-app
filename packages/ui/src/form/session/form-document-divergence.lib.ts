import type { FormItem } from '../field-config'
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
