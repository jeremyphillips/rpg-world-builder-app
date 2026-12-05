import {
  inactiveMonsterSaveResolutionClearPaths,
  isMonsterFixedAreaSaveFamily,
  monsterSaveResolutionNeedsInactiveBranchClear,
  normalizeMonsterSaveResolutionForLifecycle,
  stripInactiveMonsterSaveResolutionBranches,
  type ResolutionSelectionMode,
} from '@rpg/contracts'
import type { FormValueSync } from '@rpg/ui/form'

const MONSTER_ACTION_COLLECTIONS = [
  'actions',
  'bonusActions',
  'reactions',
  'legendaryActions',
] as const

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isSaveSelectionMode(
  value: unknown,
): value is Extract<ResolutionSelectionMode, 'targets' | 'self'> {
  return value === 'targets' || value === 'self'
}

function rowsEqual(left: unknown, right: unknown): boolean {
  return JSON.stringify(left) === JSON.stringify(right)
}

function cleanupSaveActionForLiveEdit(
  action: unknown,
  actionPath: string,
): { next: unknown; clearPaths: string[]; changed: boolean } {
  if (!isPlainRecord(action) || action.kind !== 'save') {
    return { next: action, clearPaths: [], changed: false }
  }
  const familyId = typeof action.familyId === 'string' ? action.familyId : undefined
  if (isMonsterFixedAreaSaveFamily(familyId)) {
    const resolution = action.resolution
    if (!isPlainRecord(resolution)) return { next: action, clearPaths: [], changed: false }
    const normalized = normalizeMonsterSaveResolutionForLifecycle(resolution, familyId)
    if (rowsEqual(resolution, normalized)) {
      return { next: action, clearPaths: [], changed: false }
    }
    return {
      next: { ...action, resolution: normalized },
      clearPaths: [],
      changed: true,
    }
  }

  const resolution = action.resolution
  if (!isPlainRecord(resolution) || !isSaveSelectionMode(resolution.selectionMode)) {
    return { next: action, clearPaths: [], changed: false }
  }

  const selectionMode = resolution.selectionMode
  if (!monsterSaveResolutionNeedsInactiveBranchClear(resolution, selectionMode)) {
    return { next: action, clearPaths: [], changed: false }
  }

  const clearPaths = inactiveMonsterSaveResolutionClearPaths(selectionMode).map(
    (path) => `${actionPath}.${path}`,
  )
  const stripped = stripInactiveMonsterSaveResolutionBranches(resolution)
  return {
    next: { ...action, resolution: stripped },
    clearPaths,
    changed: true,
  }
}

function cleanupMonsterActionCollection(
  collection: (typeof MONSTER_ACTION_COLLECTIONS)[number],
  values: Record<string, unknown>,
): ReturnType<FormValueSync['apply']> {
  const actions = values[collection]
  if (!Array.isArray(actions)) return undefined

  const clearPaths: string[] = []
  const nextActions = actions.map((action, index) => {
    const cleanup = cleanupSaveActionForLiveEdit(action, `${collection}.${index}`)
    if (cleanup.clearPaths.length > 0) clearPaths.push(...cleanup.clearPaths)
    return cleanup.next
  })

  const patchChanged = !rowsEqual(actions, nextActions)
  if (!patchChanged && clearPaths.length === 0) return undefined

  return {
    patch: patchChanged ? { [collection]: nextActions } : undefined,
    clearPaths,
  }
}

/** Clears inactive save branches when segmented selection mode changes in live form state. */
export function buildMonsterSaveSelectionModeValueSyncs(): FormValueSync[] {
  return MONSTER_ACTION_COLLECTIONS.map((collection) => ({
    dependsOn: [collection],
    apply: (values, changedKeys) => {
      if (!changedKeys.includes(collection)) return undefined
      return cleanupMonsterActionCollection(collection, values)
    },
  }))
}
