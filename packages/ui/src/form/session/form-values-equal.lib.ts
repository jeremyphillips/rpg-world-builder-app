function isPlainFormObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' && value !== null && !Array.isArray(value) && !(value instanceof Date)
  )
}

/** Canonical deep equality for form session baseline divergence. */
export function areFormValuesEqual(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true

  if (left instanceof Date || right instanceof Date) {
    return left instanceof Date && right instanceof Date && left.getTime() === right.getTime()
  }

  if (Array.isArray(left) && Array.isArray(right)) {
    if (left.length !== right.length) return false
    for (let index = 0; index < left.length; index++) {
      if (!areFormValuesEqual(left[index], right[index])) return false
    }
    return true
  }
  if (Array.isArray(left) || Array.isArray(right)) return false

  if (isPlainFormObject(left) && isPlainFormObject(right)) {
    const keys = new Set([...Object.keys(left), ...Object.keys(right)])
    for (const key of keys) {
      const leftValue = key in left ? left[key] : undefined
      const rightValue = key in right ? right[key] : undefined
      if (!areFormValuesEqual(leftValue, rightValue)) return false
    }
    return true
  }

  return false
}
