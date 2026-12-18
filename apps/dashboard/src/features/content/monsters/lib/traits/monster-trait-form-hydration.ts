import {
  creatureTraitPresetRowNeedsDefaultHydration,
  defaultCreatureTraitPresetConfig,
  defaultCreatureTraitTemplateConfig,
  getSaveMechanicalDescriptor,
  normalizeSaveResolutionDraft,
  resolveEnvelopeSaveCapability,
} from '@rpg/contracts'

import { reconcileSaveTargetingBindingRequirementPaths } from '../../../lib/forms/fields/resolution/resolution-target-requirement-form-sync.lib'
import { withSaveOutcomeSlots } from '../actions/save/monster-save-resolution-target.lib'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Aligns persisted save traits with `buildSaveSelectionModeValueSync('traits')` post-settle shape. */
function hydrateMonsterSaveTraitResolutionRow(
  row: Record<string, unknown>,
): Record<string, unknown> {
  const deathBurst = row.definitionId === 'death-burst'
  if (row.kind !== 'save' && !deathBurst) return row
  if (!isRecord(row.resolution)) return row

  const withOutcomes = withSaveOutcomeSlots(row as { kind?: unknown; resolution?: unknown })
  const attachment = deathBurst
    ? ({
        namespace: 'creature-trait',
        definitionId: 'death-burst',
        familyId: 'death-burst',
      } as const)
    : ({ namespace: 'creature-trait', definitionId: 'save' } as const)

  if (getSaveMechanicalDescriptor(attachment)?.presentation !== 'envelope') {
    return withOutcomes as Record<string, unknown>
  }

  const resolution = normalizeSaveResolutionDraft(
    (withOutcomes as Record<string, unknown>).resolution as never,
    attachment,
  )
  const prepared = { ...withOutcomes, resolution }
  const reconciled =
    reconcileSaveTargetingBindingRequirementPaths(
      prepared,
      resolveEnvelopeSaveCapability(attachment).targeting,
    ) ?? prepared
  // Optional `details` mounts as `''` before late baseline can absorb it post-save reset.
  if (!Object.hasOwn(reconciled, 'details')) {
    return { ...reconciled, details: '' }
  }
  return reconciled
}

/** Hydrates form rows when omitted default-equal config still binds field controls at load. */
export function hydrateMonsterTraitFormRow(row: unknown): unknown {
  if (!isRecord(row)) return row
  if (row.kind === 'template' && typeof row.templateId === 'string') {
    const defaults = defaultCreatureTraitTemplateConfig(row.templateId)
    if (!defaults) return { ...row }
    if (!Object.hasOwn(row, 'config')) {
      return { ...row, config: { ...defaults } }
    }
    return { ...row }
  }
  if (typeof row.definitionId === 'string' && row.kind !== 'template') {
    const defaults = defaultCreatureTraitPresetConfig(row.definitionId)
    if (defaults && creatureTraitPresetRowNeedsDefaultHydration(row, row.definitionId)) {
      return { ...defaults, ...row }
    }
    return { ...row }
  }
  if (row.kind === 'save' || row.definitionId === 'death-burst') {
    return hydrateMonsterSaveTraitResolutionRow(row)
  }
  return { ...row }
}

export function hydrateMonsterTraitFormRows(traits: unknown): unknown {
  if (!Array.isArray(traits)) return traits
  return traits.map(hydrateMonsterTraitFormRow)
}
