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
  const source =
    row.kind === 'save' &&
    isPlainRecord(row.resolution) &&
    isPlainRecord(row.resolution.method) &&
    isPlainRecord(row.resolution.method.dcSource)
      ? row.resolution.method.dcSource
      : undefined
  if (!source || typeof source.kind !== 'string') {
    return { next: row, clearPaths: [], changed: false }
  }

  const resolution = isPlainRecord(row.resolution) ? row.resolution : undefined
  const method = resolution && isPlainRecord(resolution.method) ? resolution.method : undefined
  if (!resolution || !method) {
    return { next: row, clearPaths: [], changed: false }
  }

  const prefix = `${rowPath}.resolution.method.dcSource`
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

  return {
    next: {
      ...row,
      resolution: {
        ...resolution,
        method: {
          ...method,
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
