import {
  formatMonsterPresetTrait,
  formatMonsterStatBlockSubject,
  getCreatureTraitVocabularyEntry,
  mergeCreatureTraitTemplateConfig,
  parseMonsterPresetTraitDraftForFormat,
  resolveTraitName,
  type ContentTrait,
  type CreatureMovementDefinition,
} from '@rpg/contracts'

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

export function traitOrdinalLabel(ordinal: number): string {
  return `Trait ${ordinal}`
}

export function rowId(row: unknown, index: number): string {
  if (isRecord(row) && typeof row.id === 'string' && row.id) return row.id
  return `index:${index}`
}

/** Numbered labels for custom traits whose stored name is empty. */
export function monsterCustomTraitFallbacks(
  rows: readonly unknown[],
  monsterName: string,
): Map<string, string> {
  const taken = new Set<string>()
  const emptyIds: string[] = []
  rows.forEach((row, index) => {
    const title = monsterTraitResolvedTitle(row, monsterName)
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

export function templateDerivedName(row: {
  id?: string
  templateId: string
  config?: unknown
  nameOverride?: string
}): string {
  const override = row.nameOverride?.trim()
  return resolveTraitName({
    kind: 'template',
    id: row.id ?? 'row',
    templateId: row.templateId,
    config: mergeCreatureTraitTemplateConfig(row.templateId, row.config),
    ...(override ? { nameOverride: override } : {}),
  } as ContentTrait)
}

/** Preview base name: resolved trait title, then the editor fallback for an empty custom trait. */
export function monsterTraitPreviewBaseName(
  row: unknown,
  monsterName: string,
  rows: readonly unknown[],
): string {
  const resolved = monsterTraitResolvedTitle(row, monsterName)
  if (resolved) return resolved
  if (!isRecord(row) || typeof row.id !== 'string' || !row.id) return ''
  return monsterCustomTraitFallbacks(rows, monsterName).get(row.id) ?? ''
}

export function presetDerivedTitle(
  row: { definitionId: string } & Record<string, unknown>,
  monsterName: string,
): string {
  const vocabularyLabel =
    getCreatureTraitVocabularyEntry(row.definitionId)?.label ?? row.definitionId
  const parsed = parseMonsterPresetTraitDraftForFormat(row)
  if (!parsed || parsed.definitionId === 'spider-climb') {
    return vocabularyLabel
  }
  const formatted = formatMonsterPresetTrait(
    formatMonsterStatBlockSubject(monsterName),
    parsed,
    {} as CreatureMovementDefinition,
  )
  return formatted?.name ?? vocabularyLabel
}

export function monsterTraitResolvedTitle(row: unknown, monsterName: string): string {
  if (isTemplateRow(row)) {
    return templateDerivedName(row)
  }
  if (isPresetRow(row)) {
    const override = storedText(isRecord(row) ? row.nameOverride : undefined)
    if (override) return override
    return presetDerivedTitle(row, monsterName)
  }
  return storedText(isRecord(row) ? row.name : undefined)
}
