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

/** Builds a session baseline after pathless reset: live values with defaults filling missing nodes. */
export function mergeParticipatingFormBaselineDocument(live: unknown, defaults: unknown): unknown {
  if (live === undefined || live === null) {
    return defaults
  }
  if (defaults === undefined || defaults === null) {
    return live
  }
  if (Array.isArray(live) || Array.isArray(defaults)) {
    return live
  }
  if (typeof live !== 'object' || typeof defaults !== 'object') {
    return live
  }
  const liveRecord = live as Record<string, unknown>
  const defaultRecord = defaults as Record<string, unknown>
  const keys = new Set([...Object.keys(defaultRecord), ...Object.keys(liveRecord)])
  const merged: Record<string, unknown> = {}
  for (const key of keys) {
    const liveValue = liveRecord[key]
    const defaultValue = defaultRecord[key]
    if (liveValue !== undefined) {
      merged[key] = mergeParticipatingFormBaselineDocument(liveValue, defaultValue)
    } else {
      merged[key] = defaultValue
    }
  }
  return merged
}
