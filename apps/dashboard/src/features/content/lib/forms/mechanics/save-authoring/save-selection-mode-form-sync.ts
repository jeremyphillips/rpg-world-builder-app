import {
  getSaveMechanicalDescriptor,
  inactiveSaveResolutionFields,
  normalizeSaveResolutionDraft,
  resolveEnvelopeSaveCapability,
} from '@rpg/contracts'
import { reconcileSaveTargetingBindingRequirementPaths } from '../../fields/resolution/resolution-target-requirement-form-sync.lib'
import type { FormValueSync } from '@rpg/ui/form'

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
        const attachment = {
          namespace,
          definitionId: deathBurst ? 'death-burst' : 'save',
          familyId,
        }
        if (getSaveMechanicalDescriptor(attachment)?.presentation !== 'envelope') return row
        const resolution = normalizeSaveResolutionDraft(row.resolution, attachment)
        const branchChanged = JSON.stringify(resolution) !== JSON.stringify(row.resolution)
        const prepared = branchChanged ? { ...row, resolution } : row
        const reconciled = reconcileSaveTargetingBindingRequirementPaths(
          prepared,
          resolveEnvelopeSaveCapability(attachment).targeting,
        )
        if (!branchChanged && !reconciled) return row
        changed = true
        const mode = resolution.selectionMode
        if (branchChanged && (mode === 'self' || mode === 'targets')) {
          const path = nestedActions ? `${collection}.actions` : collection
          clearPaths.push(
            ...inactiveSaveResolutionFields(mode).map(
              (field) => `${path}.${index}.resolution.${field}`,
            ),
          )
        }
        return reconciled ?? prepared
      })
      if (!changed) return undefined
      const patch = {
        [collection]: nestedActions && isRecord(source) ? { ...source, actions: next } : next,
      }
      return { patch, clearPaths }
    },
  }
}
