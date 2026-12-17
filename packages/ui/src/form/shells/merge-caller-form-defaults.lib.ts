function isPlainMergeObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Caller `undefined` preserves synthesized defaults; explicit values win. */
export function mergeCallerDefaultsIntoSynthesized(
  synthesized: Record<string, unknown>,
  caller: Record<string, unknown>,
): Record<string, unknown> {
  const result: Record<string, unknown> = { ...synthesized }
  for (const key of Object.keys(caller)) {
    const callerValue = caller[key]
    if (callerValue === undefined) continue
    const synthesizedValue = result[key]
    if (isPlainMergeObject(synthesizedValue) && isPlainMergeObject(callerValue)) {
      result[key] = mergeCallerDefaultsIntoSynthesized(synthesizedValue, callerValue)
    } else {
      result[key] = callerValue
    }
  }
  return result
}
