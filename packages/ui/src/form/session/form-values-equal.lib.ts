function isPlainFormObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' && value !== null && !Array.isArray(value) && !(value instanceof Date)
  )
}

function areDatesEqual(left: unknown, right: unknown): boolean | null {
  if (!(left instanceof Date) && !(right instanceof Date)) return null
  return left instanceof Date && right instanceof Date && left.getTime() === right.getTime()
}

function areArraysEqual(left: unknown[], right: unknown[]): boolean {
  if (left.length !== right.length) return false
  for (let index = 0; index < left.length; index++) {
    if (!areFormValuesEqual(left[index], right[index])) return false
  }
  return true
}

function arePlainObjectsEqual(
  left: Record<string, unknown>,
  right: Record<string, unknown>,
): boolean {
  const keys = new Set([...Object.keys(left), ...Object.keys(right)])
  for (const key of keys) {
    const leftValue = key in left ? left[key] : undefined
    const rightValue = key in right ? right[key] : undefined
    if (!areFormValuesEqual(leftValue, rightValue)) return false
  }
  return true
}

/** Canonical deep equality for form session baseline divergence. */
export function areFormValuesEqual(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true

  const datesEqual = areDatesEqual(left, right)
  if (datesEqual !== null) return datesEqual

  if (Array.isArray(left) && Array.isArray(right)) {
    return areArraysEqual(left, right)
  }
  if (Array.isArray(left) || Array.isArray(right)) return false

  if (isPlainFormObject(left) && isPlainFormObject(right)) {
    return arePlainObjectsEqual(left, right)
  }

  return false
}
