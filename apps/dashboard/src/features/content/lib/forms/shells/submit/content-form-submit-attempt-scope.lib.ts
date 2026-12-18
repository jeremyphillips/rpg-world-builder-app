/** Per-entity attempt sequence survives submit-hook remounts during in-flight persist. */
const scopedAttemptCounters = new Map<string, number>()

export function bumpContentFormSubmitAttemptScope(scopeKey: string): number {
  const next = (scopedAttemptCounters.get(scopeKey) ?? 0) + 1
  scopedAttemptCounters.set(scopeKey, next)
  return next
}

export function readContentFormSubmitAttemptScope(
  scopeKey: string | undefined,
): number | undefined {
  if (!scopeKey) return undefined
  return scopedAttemptCounters.get(scopeKey)
}
