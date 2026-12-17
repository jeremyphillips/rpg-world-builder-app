/** Deep-clone form documents so session baselines never alias live form values. */
export function cloneFormBaselineValue<T>(value: T): T {
  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(value)
    } catch {
      // Fall through for non-cloneable values.
    }
  }

  if (Array.isArray(value)) {
    return value.map((entry) => cloneFormBaselineValue(entry)) as T
  }

  if (typeof value === 'object' && value !== null) {
    if (value instanceof Date) {
      return new Date(value.getTime()) as T
    }
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, entry]) => [
        key,
        cloneFormBaselineValue(entry),
      ]),
    ) as T
  }

  return value
}
