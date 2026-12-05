import { deathBurstResolutionTargetingBinding, getSaveMechanicalDescriptor } from '@rpg/contracts'
import type { FormValueSync } from '@rpg/ui/form'

import { reconcileSaveTargetingBindingRequirementPaths } from '../../../lib/forms/fields/resolution/resolution-target-requirement-form-sync.lib'

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function rowsEqual(left: unknown, right: unknown): boolean {
  return JSON.stringify(left) === JSON.stringify(right)
}

function reconcileTraitRequirementPaths(trait: unknown): unknown {
  if (!isPlainRecord(trait)) return trait
  const definitionId = trait.definitionId
  if (typeof definitionId !== 'string') return trait
  const descriptor = getSaveMechanicalDescriptor({
    namespace: 'creature-trait',
    definitionId,
    familyId: definitionId,
  })
  if (!descriptor || descriptor.presentation !== 'envelope') return trait
  const binding = deathBurstResolutionTargetingBinding()
  const reconciled = reconcileSaveTargetingBindingRequirementPaths(trait, binding)
  return reconciled ?? trait
}

/** Reconciles occupant requirement rows on registered trait preset saves (for example death-burst). */
export function buildMonsterTraitRequirementValueSyncs(): FormValueSync[] {
  return [
    {
      dependsOn: ['traits'],
      apply: (values, changedKeys) => {
        if (!changedKeys.includes('traits')) return undefined
        const traits = values.traits
        if (!Array.isArray(traits)) return undefined
        const next = traits.map(reconcileTraitRequirementPaths)
        if (rowsEqual(traits, next)) return undefined
        return { traits: next }
      },
    },
  ]
}
