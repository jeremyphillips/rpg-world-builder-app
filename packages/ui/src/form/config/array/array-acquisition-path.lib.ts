import { resolveDependsOnWatchName } from '../form-depends-on.lib'

/** Parent form path for an array whose RHF name is `arrayConfigName` under `arrayFullName`. */
export function deriveArrayScopePrefix(arrayFullName: string, arrayConfigName: string): string {
  if (!arrayConfigName || arrayFullName === arrayConfigName) return ''
  const dottedSuffix = `.${arrayConfigName}`
  if (arrayFullName.endsWith(dottedSuffix)) {
    return arrayFullName.slice(0, arrayFullName.length - dottedSuffix.length)
  }
  return ''
}

/**
 * Qualifies callback paths for array add-menu `select` and custom remove handlers.
 * Absolute paths that already begin with the derived scope are returned unchanged.
 */
export function resolveArrayAcquisitionPath(
  path: string,
  arrayFullName: string,
  arrayConfigName: string,
): string {
  const scopePrefix = deriveArrayScopePrefix(arrayFullName, arrayConfigName)
  if (!scopePrefix) return path
  if (path === scopePrefix || path.startsWith(`${scopePrefix}.`)) return path
  return resolveDependsOnWatchName(path, scopePrefix)
}
