import { defaultCreatureTraitTemplateConfig } from '@rpg/contracts'

import { monsterTraitPresetDefaults } from './monster-trait-preset-fields'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function mergeRecordDefaults(
  defaults: Record<string, unknown>,
  partial: Record<string, unknown>,
): Record<string, unknown> {
  const merged = { ...defaults }
  for (const [key, value] of Object.entries(partial)) {
    if (isRecord(value) && isRecord(merged[key]) && !Array.isArray(merged[key])) {
      merged[key] = mergeRecordDefaults(merged[key], value)
    } else if (value !== undefined) {
      merged[key] = value
    }
  }
  return merged
}

/** Hydrates form rows so omitted default-equal config still binds field controls. */
export function hydrateMonsterTraitFormRow(row: unknown): unknown {
  if (!isRecord(row)) return row
  if (row.kind === 'template' && typeof row.templateId === 'string') {
    const defaults = defaultCreatureTraitTemplateConfig(row.templateId)
    if (!defaults) return { ...row }
    const config = Object.hasOwn(row, 'config') ? row.config : undefined
    if (config === undefined) {
      return { ...row, config: { ...defaults } }
    }
    if (!isRecord(config)) return { ...row }
    return { ...row, config: mergeRecordDefaults(defaults, config) }
  }
  if (typeof row.preset === 'string' && row.kind !== 'template') {
    return { ...monsterTraitPresetDefaults(row.preset), ...row }
  }
  return { ...row }
}

export function hydrateMonsterTraitFormRows(traits: unknown): unknown {
  if (!Array.isArray(traits)) return traits
  return traits.map(hydrateMonsterTraitFormRow)
}
