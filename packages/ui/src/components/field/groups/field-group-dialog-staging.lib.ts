export function readNamePrefixValues(
  values: Record<string, unknown>,
  namePrefix: string | undefined,
): Record<string, unknown> {
  if (!namePrefix) return { ...values }
  const nested = namePrefix.split('.').reduce<unknown>((acc, segment) => {
    if (acc == null || typeof acc !== 'object') return undefined
    return (acc as Record<string, unknown>)[segment]
  }, values)
  if (nested == null || typeof nested !== 'object' || Array.isArray(nested)) return {}
  return { ...(nested as Record<string, unknown>) }
}

export function stagedDraftsEqual(
  left: Record<string, unknown>,
  right: Record<string, unknown>,
): boolean {
  return JSON.stringify(left) === JSON.stringify(right)
}
