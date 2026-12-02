import {
  mergeCreatureTraitTemplateConfig,
  projectContentRowDisplayTitle,
  resolvedDisplayNameName,
  resolveCreatureTraitAssignmentDisplayName,
  resolveTraitDisplayName,
  type ContentTrait,
} from '@rpg/contracts'

import { resolveContentRowIdentity } from '../../../facing/resolve-content-row-identity'
import { TRAIT_MASTER_DETAIL_ITEM_NOUN } from '../../../species/lib/species-trait-form-labels'
import { resolveMonsterTraitRowTitleConfig } from './monster-trait-row-title'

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

/** Preview base name via shared row identity and the display projector. */
export function monsterTraitPreviewBaseName(
  row: unknown,
  monsterName: string,
  rows: readonly unknown[],
): string {
  const config = resolveMonsterTraitRowTitleConfig(monsterName)
  const index = rows.findIndex(
    (candidate) => isRecord(candidate) && isRecord(row) && candidate.id === row.id,
  )
  const binding = resolveContentRowIdentity({
    contentKey: config.contentKey,
    row,
    index: index >= 0 ? index : 0,
    rows,
    itemNoun: TRAIT_MASTER_DETAIL_ITEM_NOUN,
    env: config.env,
  })
  return projectContentRowDisplayTitle({
    identity: binding.identity,
    itemNoun: TRAIT_MASTER_DETAIL_ITEM_NOUN.label,
  })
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
