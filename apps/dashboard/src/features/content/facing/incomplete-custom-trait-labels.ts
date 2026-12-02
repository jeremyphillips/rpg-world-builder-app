import {
  mergeCreatureTraitTemplateConfig,
  resolvedDisplayNameName,
  resolveCreatureTraitAssignmentDisplayName,
  resolveTraitDisplayName,
  type ContentTrait,
} from '@rpg/contracts'

function isRecord(row: unknown): row is Record<string, unknown> {
  return typeof row === 'object' && row !== null
}

function isTemplateRow(row: unknown): row is Record<string, unknown> & { templateId: string } {
  return isRecord(row) && typeof row.templateId === 'string'
}

function isPresetRow(row: unknown): row is { definitionId: string } & Record<string, unknown> {
  return isRecord(row) && typeof row.definitionId === 'string' && !isTemplateRow(row)
}

function storedText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

export function traitOrdinalLabel(ordinal: number): string {
  return `Trait ${ordinal}`
}

export function rowId(row: unknown, index: number): string {
  if (isRecord(row) && typeof row.id === 'string' && row.id) return row.id
  return `index:${index}`
}

function monsterTraitResolvedTitle(row: unknown): string {
  if (isTemplateRow(row)) {
    const trait = {
      kind: 'template' as const,
      id: typeof row.id === 'string' ? row.id : 'row',
      templateId: row.templateId,
      familyId: typeof row.familyId === 'string' ? row.familyId : undefined,
      recognizedPresetId:
        typeof row.recognizedPresetId === 'string' ? row.recognizedPresetId : undefined,
      config: mergeCreatureTraitTemplateConfig(
        row.templateId,
        'config' in row ? row.config : undefined,
      ),
      nameOverride: typeof row.nameOverride === 'string' ? row.nameOverride : undefined,
    } satisfies ContentTrait
    return resolvedDisplayNameName(resolveTraitDisplayName(trait))
  }
  if (isPresetRow(row)) {
    const override = storedText(row.nameOverride)
    if (override) return override
    return resolvedDisplayNameName(resolveCreatureTraitAssignmentDisplayName(row as never))
  }
  return storedText(isRecord(row) ? row.name : undefined)
}

/** Numbered labels for custom traits whose stored name is empty. */
export function incompleteCustomTraitLabels(rows: readonly unknown[]): Map<string, string> {
  const taken = new Set<string>()
  const emptyIds: string[] = []
  rows.forEach((row, index) => {
    const title = monsterTraitResolvedTitle(row)
    if (title) {
      taken.add(title)
      return
    }
    if (!isPresetRow(row) && !isTemplateRow(row)) emptyIds.push(rowId(row, index))
  })

  const fallbacks = new Map<string, string>()
  let ordinal = 1
  for (const id of emptyIds) {
    let label = traitOrdinalLabel(ordinal)
    while (taken.has(label)) {
      ordinal += 1
      label = traitOrdinalLabel(ordinal)
    }
    fallbacks.set(id, label)
    taken.add(label)
    ordinal += 1
  }
  return fallbacks
}
