import {
  creatureTraitPresetRowNeedsDefaultHydration,
  defaultCreatureTraitPresetConfig,
  defaultCreatureTraitTemplateConfig,
} from '@rpg/contracts'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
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
  return { ...row }
}

export function hydrateMonsterTraitFormRows(traits: unknown): unknown {
  if (!Array.isArray(traits)) return traits
  return traits.map(hydrateMonsterTraitFormRow)
}
