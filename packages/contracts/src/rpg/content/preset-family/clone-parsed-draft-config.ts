import type { ParsedDraftConfig } from './preset-family-types'

function cloneJsonLikeValue(value: unknown): unknown {
  if (value === null || typeof value !== 'object') {
    return value
  }
  if (Array.isArray(value)) {
    return value.map(cloneJsonLikeValue)
  }
  const clone: Record<string, unknown> = {}
  for (const [key, entry] of Object.entries(value)) {
    clone[key] = cloneJsonLikeValue(entry)
  }
  return clone
}

/** Deep-clone registration draft config without DOM `structuredClone` (ES2023-only dependents). */
export function cloneParsedDraftConfig<T extends ParsedDraftConfig>(value: T): T {
  return cloneJsonLikeValue(value) as T
}
