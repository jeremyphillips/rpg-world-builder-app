import { areFormValuesEqual } from '@rpg/ui/form'

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Deep-fills only keys that are missing or `undefined` on `liveRow` from `baselineRow`.
 * Never overwrites defined values (including `false`, `''`, `0`, `null`, `[]`).
 * Nested plain objects are merged recursively; live arrays are never replaced.
 */
export function deepFillStructuralRow(baselineRow: unknown, liveRow: unknown): unknown {
  if (!isPlainRecord(baselineRow)) {
    return liveRow ?? baselineRow
  }

  const live = isPlainRecord(liveRow) ? liveRow : {}
  const next: Record<string, unknown> = { ...live }

  for (const [key, baselineValue] of Object.entries(baselineRow)) {
    const hasKey = Object.prototype.hasOwnProperty.call(live, key)
    const liveValue = live[key]

    if (isPlainRecord(baselineValue) && isPlainRecord(liveValue)) {
      const filled = deepFillStructuralRow(baselineValue, liveValue)
      if (!areFormValuesEqual(filled, liveValue)) {
        next[key] = filled
      }
      continue
    }

    if (hasKey && liveValue !== undefined) {
      continue
    }

    if (isPlainRecord(baselineValue)) {
      next[key] = deepFillStructuralRow(baselineValue, hasKey ? liveValue : undefined)
      continue
    }

    next[key] = baselineValue
  }

  return next
}

/**
 * Repairs field-array rows when live length matches baseline length.
 * Returns `null` when no fill is needed (canonical equality already holds).
 */
export function repairStructuralFieldArrayRows(
  baselineRows: readonly unknown[],
  liveRows: readonly unknown[],
): unknown[] | null {
  if (baselineRows.length !== liveRows.length) {
    return null
  }

  const repaired = baselineRows.map((baselineRow, index) =>
    deepFillStructuralRow(baselineRow, liveRows[index]),
  )

  if (areFormValuesEqual(repaired, liveRows)) {
    return null
  }

  return repaired
}
