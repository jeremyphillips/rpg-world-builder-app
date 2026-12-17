import { getMemoizedFormOwnership } from '../ownership/memoized-form-ownership.lib'
import { lookupRegistryEntry } from '../config/field-registry.lib'
import type { FormItem } from '../field-config'

function orderedUnique(paths: readonly string[]): string[] {
  const seen = new Set<string>()
  const ordered: string[] = []
  for (const path of paths) {
    if (!path || seen.has(path)) continue
    seen.add(path)
    ordered.push(path)
  }
  return ordered
}

/**
 * Bound paths plus named group parents that own cross-field refinements (registry
 * `exactPath` control entries), so `trigger` refreshes parent-owned issues too.
 */
export function resolveFieldCommitValidationScope(
  boundPaths: readonly string[],
  fields: readonly FormItem[],
): string[] {
  if (boundPaths.length === 0) return []

  const { registry } = getMemoizedFormOwnership(fields)
  const scope = new Set<string>(boundPaths)

  for (const boundPath of boundPaths) {
    const segments = boundPath.split('.').filter(Boolean)
    for (let length = segments.length - 1; length > 0; length -= 1) {
      const ancestor = segments.slice(0, length).join('.')
      const match = lookupRegistryEntry(registry, ancestor, { mode: 'exact' })
      if (match?.entry.role === 'control' && match.entry.exactPath) {
        scope.add(ancestor)
      }
    }
  }

  return orderedUnique([...scope])
}

export function fieldCommitScopeKey(validationPaths: readonly string[]): string {
  return orderedUnique(validationPaths).join('\0')
}
