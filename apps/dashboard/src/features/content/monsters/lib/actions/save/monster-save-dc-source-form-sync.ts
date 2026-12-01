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

function inactiveSaveDcSourceClearPaths(dcSource: Record<string, unknown>): string[] {
  if (dcSource.kind === 'fixed') return ['reference', 'proficient']
  if (dcSource.kind === 'ability') return ['dc']
  return ['reference', 'proficient', 'dc']
}

function cleanupRowDcSource(
  row: Record<string, unknown>,
  rowPath: string,
): { next: Record<string, unknown>; clearPaths: string[]; changed: boolean } {
  const saveDcSource =
    row.kind === 'save' &&
    isPlainRecord(row.resolution) &&
    isPlainRecord(row.resolution.method) &&
    isPlainRecord(row.resolution.method.dcSource)
      ? row.resolution.method.dcSource
      : undefined
  const proseDcSource =
    isPlainRecord(row.savingThrow) &&
    isPlainRecord(row.savingThrow.method) &&
    isPlainRecord(row.savingThrow.method.dcSource)
      ? row.savingThrow.method.dcSource
      : undefined
  const source = saveDcSource ?? proseDcSource
  if (!source || typeof source.kind !== 'string') {
    return { next: row, clearPaths: [], changed: false }
  }

  const prefix =
    saveDcSource != null
      ? `${rowPath}.resolution.method.dcSource`
      : `${rowPath}.savingThrow.method.dcSource`
  const clearPaths = inactiveSaveDcSourceClearPaths(source).map((key) => `${prefix}.${key}`)
  const hasInactive =
    clearPaths.length > 0 &&
    clearPaths.some((path) => {
      const key = path.split('.').at(-1)
      return key != null && source[key] !== undefined
    })
  if (!hasInactive) return { next: row, clearPaths: [], changed: false }

  const nextSource = { ...source }
  for (const path of clearPaths) {
    const key = path.split('.').at(-1)
    if (key) delete nextSource[key]
  }

  if (saveDcSource != null) {
    return {
      next: {
        ...row,
        resolution: {
          ...row.resolution,
          method: {
            ...(row.resolution as Record<string, unknown>).method,
            dcSource: nextSource,
          },
        },
      },
      clearPaths,
      changed: true,
    }
  }

  return {
    next: {
      ...row,
      savingThrow: {
        ...row.savingThrow,
        method: {
          ...(row.savingThrow as Record<string, unknown>).method,
          dcSource: nextSource,
        },
      },
    },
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
    if (!isPlainRecord(action)) return action
    const cleanup = cleanupRowDcSource(action, `${collection}.${index}`)
    if (cleanup.clearPaths.length > 0) clearPaths.push(...cleanup.clearPaths)
    return cleanup.changed ? cleanup.next : action
  })

  const changed = JSON.stringify(actions) !== JSON.stringify(nextActions)
  if (!changed && clearPaths.length === 0) return undefined
  return {
    patch: changed ? { [collection]: nextActions } : undefined,
    clearPaths,
  }
}

/** Clears inactive `dcSource` fragments when save DC mode changes in live form state. */
export function buildMonsterSaveDcSourceValueSyncs(): FormValueSync[] {
  return MONSTER_ACTION_COLLECTIONS.map((collection) => ({
    dependsOn: [collection],
    apply: (values, changedKeys) => {
      if (!changedKeys.includes(collection)) return undefined
      return cleanupMonsterActionCollection(collection, values)
    },
  }))
}
