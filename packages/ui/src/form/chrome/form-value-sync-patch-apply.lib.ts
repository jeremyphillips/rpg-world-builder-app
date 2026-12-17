import type { UseFormReturn } from 'react-hook-form'

import type { FormValueSync } from '../field-config'
import { readFormValuePath } from '../session/form-document-divergence.lib'
import { areFormValuesEqual } from '../session/form-values-equal.lib'

import { flattenPatchToLeafSetValues } from './form-value-sync-patch.lib'

export function isSyncPathOwnedByDriver(
  path: string,
  sync: FormValueSync,
  patchTopLevelKeys: readonly string[],
): boolean {
  if (sync.ownedPaths && sync.ownedPaths.length > 0) {
    return sync.ownedPaths.some((owned) => path === owned || path.startsWith(`${owned}.`))
  }
  const topLevel = path.split('.')[0] ?? path
  return patchTopLevelKeys.includes(topLevel)
}

export function shouldSkipSyncWrite(
  form: UseFormReturn,
  path: string,
  nextValue: unknown,
  options: {
    sync: FormValueSync
    changedKeys: readonly string[]
    patchTopLevelKeys: readonly string[]
    isClear?: boolean
  },
): boolean {
  const driverApplies = options.sync.dependsOn.some((name) => options.changedKeys.includes(name))
  if (!driverApplies) return true

  if (options.sync.preserveTouchedPaths?.some((p) => path === p || path.startsWith(`${p}.`))) {
    return true
  }

  const liveValue = readFormValuePath(form.getValues(), path)
  if (options.isClear) {
    return liveValue === undefined
  }
  if (areFormValuesEqual(liveValue, nextValue)) {
    return true
  }

  if (options.sync.ownedPaths && options.sync.ownedPaths.length > 0) {
    if (!isSyncPathOwnedByDriver(path, options.sync, options.patchTopLevelKeys)) {
      return true
    }
    return false
  }

  const owned = isSyncPathOwnedByDriver(path, options.sync, options.patchTopLevelKeys)
  if (!owned && form.getFieldState(path).isTouched) {
    return true
  }

  return false
}

/** Top-level patch keys considered owned when `ownedPaths` is omitted on the sync. */
export function collectPatchTopLevelKeys(patch: Record<string, unknown>): string[] {
  return Object.keys(patch)
}

/** Leaf paths from a patch object, including nested object expansion. */
export function collectPatchLeafPaths(patch: Record<string, unknown>): string[] {
  return flattenPatchToLeafSetValues(patch).map((entry) => entry.path)
}
