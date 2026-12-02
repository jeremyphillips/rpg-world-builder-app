import {
  mergeCreatureTraitTemplateConfig,
  resolvedDisplayNameName,
  resolveCreatureTraitAssignmentDisplayName,
  resolveTraitDisplayName,
  type ContentTrait,
} from '@rpg/contracts'

import { incompleteCustomTraitLabels } from '../../../facing/incomplete-custom-trait-labels'

function isRecord(row: unknown): row is Record<string, unknown> {
  return typeof row === 'object' && row !== null
}

function isTemplateRow(row: unknown): row is {
  id?: string
  templateId: string
  config?: unknown
} {
  return isRecord(row) && typeof row.templateId === 'string'
}

function isPresetRow(row: unknown): row is { definitionId: string } & Record<string, unknown> {
  return isRecord(row) && typeof row.definitionId === 'string' && !isTemplateRow(row)
}

function storedText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

export function templateDerivedName(row: {
  id?: string
  templateId: string
  config?: unknown
  nameOverride?: string
}): string {
  const trait = {
    kind: 'template' as const,
    id: row.id ?? 'row',
    templateId: row.templateId,
    config: mergeCreatureTraitTemplateConfig(row.templateId, row.config),
    ...(row.nameOverride?.trim() ? { nameOverride: row.nameOverride.trim() } : {}),
  } satisfies ContentTrait
  return resolvedDisplayNameName(resolveTraitDisplayName(trait))
}

/** Preview base name: resolved trait identity, then the editor fallback for an empty custom trait. */
export function monsterTraitPreviewBaseName(
  row: unknown,
  _monsterName: string,
  rows: readonly unknown[],
): string {
  const resolved = monsterTraitResolvedTitle(row)
  if (resolved) return resolved
  if (!isRecord(row) || typeof row.id !== 'string' || !row.id) return ''
  return incompleteCustomTraitLabels(rows).get(row.id) ?? ''
}

export function monsterTraitResolvedTitle(row: unknown): string {
  if (isTemplateRow(row)) {
    return templateDerivedName(row)
  }
  if (isPresetRow(row)) {
    const override = storedText(row.nameOverride)
    if (override) return override
    return resolvedDisplayNameName(resolveCreatureTraitAssignmentDisplayName(row as never))
  }
  return storedText(isRecord(row) ? row.name : undefined)
}
