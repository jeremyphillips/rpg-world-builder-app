import { normalizeSaveResolutionDraft } from '@rpg/contracts'
import type { FormValueSync } from '@rpg/ui/form'

const INACTIVE_PATHS = {
  self: ['target', 'origin'],
  targets: ['areaOfEffect', 'origin', 'occupantRequirements'],
} as const

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function buildSaveSelectionModeValueSync(
  collection: string,
  namespace: 'monster-action' | 'creature-trait',
  nestedActions = false,
): FormValueSync {
  return {
    dependsOn: [collection],
    apply(values, changedKeys) {
      if (!changedKeys.includes(collection)) return undefined
      const source = values[collection]
      const rows = nestedActions && isRecord(source) ? source.actions : source
      if (!Array.isArray(rows)) return undefined

      const clearPaths: string[] = []
      let changed = false
      const next = rows.map((row, index) => {
        if (!isRecord(row) || !isRecord(row.resolution)) return row
        const deathBurst = namespace === 'creature-trait' && row.definitionId === 'death-burst'
        if (row.kind !== 'save' && !deathBurst) return row
        const familyId = deathBurst
          ? 'death-burst'
          : namespace === 'monster-action' && typeof row.familyId === 'string'
            ? row.familyId
            : undefined
        const resolution = normalizeSaveResolutionDraft(row.resolution, {
          namespace,
          definitionId: deathBurst ? 'death-burst' : 'save',
          familyId,
        })
        if (JSON.stringify(resolution) === JSON.stringify(row.resolution)) return row
        changed = true
        const mode = resolution.selectionMode
        if (mode === 'self' || mode === 'targets') {
          const path = nestedActions ? `${collection}.actions` : collection
          clearPaths.push(
            ...INACTIVE_PATHS[mode].map((field) => `${path}.${index}.resolution.${field}`),
          )
        }
        return { ...row, resolution }
      })
      if (!changed) return undefined
      const patch = {
        [collection]: nestedActions && isRecord(source) ? { ...source, actions: next } : next,
      }
      return { patch, clearPaths }
    },
  }
}
