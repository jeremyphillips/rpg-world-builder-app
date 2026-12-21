import type { z } from 'zod'
import {
  formatRestRecoveryLabel,
  formatSpellSlotLevelLabel,
  MAX_SPELL_SLOT_LEVEL,
  type RestKind,
  type RestRecovery,
  normalizeSlotCounts,
  refineLeveledSlotRows,
  refinePactSlotRows,
  type LeveledSlotRow,
  type PactSlotRow,
  type SlotProgression,
  buildAuthoredLevelsFromProgressionRows,
  classifyPactCellDraftPair,
  formatResolvedSlotCellPlaceholder,
  leveledRowHasPositiveGrant,
  mergeAuthoredSlotRowsWithDormant,
  normalizeAuthoredLeveledSlotStorage,
  normalizeAuthoredLeveledSlotRowFromDraft,
  normalizeAuthoredPactSlotRowFromDraft,
  pactRowHasPositiveGrant,
  parseSlotCountCellStrict,
  resolveSlotProgressionEditorRowState,
  resolveSlotProgressionRestoreAction,
  resolveSlotProgressionValuesNotice,
  slotProgressionRestoreActionLabel,
  sparseSlotProgressionForResolve,
  SLOT_PROGRESSION_PREVIEW_HINT_BY_EXTENSION,
  SLOT_PROGRESSION_SECTION_CAPTION,
  spellcastingProgressionValidationMessages,
  resolveSlotProgressionBuilderCap,
  type ResolveSlotProgressionBuilderCapInput,
  validateMergedSlotProgressionRows,
  slotProgressionsStructurallyEqual,
  resolveSlotRowAtLevel,
} from '@rpg/contracts'
import { joinInlineMetadata } from '@rpg/contracts/primitives'

import {
  createFixedLevelsTableBuilderDraft,
  isTableBuilderCellBlank,
  parseLevelDraft,
  type TableBuilderCellDraft,
  type TableBuilderDraftValidationResult,
  type TableBuilderExtendedProgression,
  type TableBuilderFixedColumnDefinition,
  type TableBuilderFormValues,
  type TableBuilderHostConfig,
  type TableBuilderRowRestoreAction,
} from '@/lib/table-builder/domain'
import { buildAllowedLevels } from './xp-thresholds-field.lib'

export const LEVELED_SLOT_COLUMN_KEY_PREFIX = 'slot-level-'
export const PACT_SLOT_COUNT_COLUMN_KEY = 'pact-slot-count'
export const PACT_SLOT_LEVEL_COLUMN_KEY = 'pact-slot-level'

export const PACT_SLOT_COUNT_COLUMN_LABEL = 'Slots'
export const PACT_SLOT_LEVEL_COLUMN_LABEL = 'Slot level'

export const SLOT_PROGRESSION_VALUES_HINT =
  'Override a level to enter slot counts. Inherited levels show carried values until you override them.'

export type SlotProgressionTableKind = Extract<SlotProgression['kind'], 'leveled' | 'pact'>

export type SlotProgressionBuilderSession = {
  progression: SlotProgression
  frozenEffectiveMaxLevel: number
  maxCharacterLevel: number
  extendedTierName?: string
  dormantRows: SlotProgression['rows']
  requirePositiveGrant: boolean
}

/** Data-derived fixed columns for leveled slot matrices (1st–9th). */
export function resolveLeveledSlotFixedColumns(): readonly TableBuilderFixedColumnDefinition[] {
  return Array.from({ length: MAX_SPELL_SLOT_LEVEL }, (_, index) => {
    const slotLevel = index + 1
    return {
      semanticKey: `${LEVELED_SLOT_COLUMN_KEY_PREFIX}${slotLevel}`,
      label: formatSpellSlotLevelLabel(slotLevel),
      valueType: 'number' as const,
      format: 'plain' as const,
    }
  })
}

/** Data-derived fixed columns for pact slot progressions. */
export function resolvePactSlotFixedColumns(): readonly TableBuilderFixedColumnDefinition[] {
  return [
    {
      semanticKey: PACT_SLOT_COUNT_COLUMN_KEY,
      label: PACT_SLOT_COUNT_COLUMN_LABEL,
      valueType: 'number',
      format: 'plain',
    },
    {
      semanticKey: PACT_SLOT_LEVEL_COLUMN_KEY,
      label: PACT_SLOT_LEVEL_COLUMN_LABEL,
      valueType: 'number',
      format: 'plain',
    },
  ]
}

export function resolveSlotProgressionFixedColumns(
  kind: SlotProgressionTableKind,
): readonly TableBuilderFixedColumnDefinition[] {
  return kind === 'leveled' ? resolveLeveledSlotFixedColumns() : resolvePactSlotFixedColumns()
}

export function resolveSlotProgressionBuilderCapContext(
  input: ResolveSlotProgressionBuilderCapInput,
) {
  return resolveSlotProgressionBuilderCap(input)
}

export { SLOT_PROGRESSION_SECTION_CAPTION }

function resolveSlotProgressionExtendedProgression(input: {
  frozenEffectiveMaxLevel: number
  maxCharacterLevel: number
  extendedTierName?: string
}): TableBuilderExtendedProgression | undefined {
  if (input.frozenEffectiveMaxLevel <= input.maxCharacterLevel) return undefined
  const tierName = input.extendedTierName?.trim()
  if (!tierName) return undefined
  return {
    standardMaxLevel: input.maxCharacterLevel,
    tierName,
  }
}

function authoredLevelSet(draft: TableBuilderFormValues): Set<number> {
  return new Set(draft.authoredLevels ?? [])
}

function columnSemanticKeys(draft: TableBuilderFormValues): string[] {
  return draft.columns.map((column) => column.key)
}

function mapAuthoredRowsFromDraft(
  progression: SlotProgression,
  draft: TableBuilderFormValues,
): LeveledSlotRow[] | PactSlotRow[] {
  const levels = authoredLevelSet(draft)
  const keys = columnSemanticKeys(draft)

  const rows: Array<LeveledSlotRow | PactSlotRow> = []
  for (const row of draft.rows) {
    const level = parseLevelDraft(row.level ?? '')
    if (level === undefined || !levels.has(level)) continue

    if (progression.kind === 'pact') {
      const cells = Object.fromEntries(
        Object.entries(row.cells).map(([key, value]) => [
          key,
          typeof value === 'string' ? value : undefined,
        ]),
      )
      const normalized = normalizeAuthoredPactSlotRowFromDraft(level, cells)
      if (normalized !== 'invalid') rows.push(normalized)
      continue
    }

    const cells = Object.fromEntries(
      Object.entries(row.cells).map(([key, value]) => [
        key,
        typeof value === 'string' ? value : undefined,
      ]),
    )
    rows.push(normalizeAuthoredLeveledSlotRowFromDraft(level, keys, cells))
  }

  return rows.sort((left, right) => left.level - right.level)
}

type CollectedRefinementIssue = {
  path: (string | number)[]
  message: string
}

function collectLeveledRefinementIssues(
  rows: readonly LeveledSlotRow[],
): CollectedRefinementIssue[] {
  const issues: CollectedRefinementIssue[] = []
  const ctx = {
    addIssue: (issue: { message: string; path?: (string | number)[] }) => {
      issues.push({ path: issue.path ?? [], message: issue.message })
    },
  } as unknown as z.RefinementCtx

  refineLeveledSlotRows(rows, ctx, ['rows'])
  return issues
}

function collectPactRefinementIssues(rows: readonly PactSlotRow[]): CollectedRefinementIssue[] {
  const issues: CollectedRefinementIssue[] = []
  const ctx = {
    addIssue: (issue: { message: string; path?: (string | number)[] }) => {
      issues.push({ path: issue.path ?? [], message: issue.message })
    },
  } as unknown as z.RefinementCtx

  refinePactSlotRows(rows, ctx, ['rows'])
  return issues
}

function findDraftRowIndexByLevel(
  draft: TableBuilderFormValues,
  level: number,
): number | undefined {
  const index = draft.rows.findIndex((row) => parseLevelDraft(row.level ?? '') === level)
  return index >= 0 ? index : undefined
}

// fallow-ignore-next-line complexity
function mapLeveledSlotIssueToFormPath(
  issue: CollectedRefinementIssue,
  draft: TableBuilderFormValues,
  rows: readonly LeveledSlotRow[],
): { path: string; message: string } | null {
  const rowIndex = issue.path[1]
  const field = issue.path[2]
  if (typeof rowIndex !== 'number' || typeof field !== 'string') return null

  const row = rows[rowIndex]
  if (row === undefined) return null

  const draftRowIndex = findDraftRowIndexByLevel(draft, row.level)
  if (draftRowIndex === undefined) return null

  if (field === 'level') {
    return { path: `rows.${draftRowIndex}.level`, message: issue.message }
  }

  if (field === 'slots') {
    const previousRow = rows[rowIndex - 1]
    if (previousRow !== undefined) {
      const previousSlots = normalizeSlotCounts(previousRow.slots)
      const currentSlots = normalizeSlotCounts(row.slots)
      for (let slotLevel = 1; slotLevel <= MAX_SPELL_SLOT_LEVEL; slotLevel += 1) {
        const previousCount = previousSlots[slotLevel - 1] ?? 0
        const currentCount = currentSlots[slotLevel - 1] ?? 0
        if (currentCount < previousCount) {
          const columnKey = draft.columns[slotLevel - 1]?.key
          if (columnKey !== undefined) {
            return {
              path: `rows.${draftRowIndex}.cells.${columnKey}`,
              message: issue.message,
            }
          }
        }
      }
    }

    const fallbackColumnKey = draft.columns[0]?.key
    if (fallbackColumnKey === undefined) return null
    return {
      path: `rows.${draftRowIndex}.cells.${fallbackColumnKey}`,
      message: issue.message,
    }
  }

  return null
}

function mapPactSlotIssueToFormPath(
  issue: CollectedRefinementIssue,
  draft: TableBuilderFormValues,
  rows: readonly PactSlotRow[],
): { path: string; message: string } | null {
  const rowIndex = issue.path[1]
  const field = issue.path[2]
  if (typeof rowIndex !== 'number' || typeof field !== 'string') return null

  const row = rows[rowIndex]
  if (row === undefined) return null

  const draftRowIndex = findDraftRowIndexByLevel(draft, row.level)
  if (draftRowIndex === undefined) return null

  if (field === 'level') {
    return { path: `rows.${draftRowIndex}.level`, message: issue.message }
  }

  if (field === 'slotCount') {
    return {
      path: `rows.${draftRowIndex}.cells.${PACT_SLOT_COUNT_COLUMN_KEY}`,
      message: issue.message,
    }
  }

  if (field === 'slotLevel') {
    return {
      path: `rows.${draftRowIndex}.cells.${PACT_SLOT_LEVEL_COLUMN_KEY}`,
      message: issue.message,
    }
  }

  return null
}

function validateAuthoredCellDrafts(
  progression: SlotProgression,
  draft: TableBuilderFormValues,
): TableBuilderDraftValidationResult {
  const levels = authoredLevelSet(draft)
  const errors: Array<{ path: string; message: string }> = []

  draft.rows.forEach((row, rowIndex) => {
    const level = parseLevelDraft(row.level ?? '')
    if (level === undefined || !levels.has(level)) return

    if (progression.kind === 'pact') {
      const countRaw = row.cells[PACT_SLOT_COUNT_COLUMN_KEY]
      const levelRaw = row.cells[PACT_SLOT_LEVEL_COLUMN_KEY]
      const countString = typeof countRaw === 'string' ? countRaw : undefined
      const levelString = typeof levelRaw === 'string' ? levelRaw : undefined

      if (parseSlotCountCellStrict(countString).kind === 'invalid') {
        errors.push({
          path: `rows.${rowIndex}.cells.${PACT_SLOT_COUNT_COLUMN_KEY}`,
          message: spellcastingProgressionValidationMessages.slotCellInvalidNumber(),
        })
      }
      if (parseSlotCountCellStrict(levelString).kind === 'invalid') {
        errors.push({
          path: `rows.${rowIndex}.cells.${PACT_SLOT_LEVEL_COLUMN_KEY}`,
          message: spellcastingProgressionValidationMessages.slotCellInvalidNumber(),
        })
      }
      if (classifyPactCellDraftPair(countString, levelString) === 'invalid') {
        errors.push({
          path: `rows.${rowIndex}.cells.${PACT_SLOT_COUNT_COLUMN_KEY}`,
          message: spellcastingProgressionValidationMessages.pactSlotPairIncomplete(),
        })
      }
      return
    }

    for (const column of draft.columns) {
      const raw = row.cells[column.key]
      if (raw === undefined || isTableBuilderCellBlank(raw) || typeof raw !== 'string') continue
      if (parseSlotCountCellStrict(raw).kind === 'invalid') {
        errors.push({
          path: `rows.${rowIndex}.cells.${column.key}`,
          message: spellcastingProgressionValidationMessages.slotCellInvalidNumber(),
        })
      }
    }
  })

  if (errors.length === 0) return { valid: true }
  return { valid: false, errors }
}

function validatePositiveGrantRequirement(
  session: SlotProgressionBuilderSession,
  authoredRows: readonly LeveledSlotRow[] | readonly PactSlotRow[],
): TableBuilderDraftValidationResult {
  if (!session.requirePositiveGrant) return { valid: true }

  const hasGrant =
    session.progression.kind === 'pact'
      ? (authoredRows as PactSlotRow[]).some(pactRowHasPositiveGrant)
      : (authoredRows as LeveledSlotRow[]).some((row) => leveledRowHasPositiveGrant(row.slots))

  if (hasGrant) return { valid: true }

  return {
    valid: false,
    errors: [
      {
        path:
          'rows.0.cells.' +
          (session.progression.kind === 'pact'
            ? PACT_SLOT_COUNT_COLUMN_KEY
            : (resolveLeveledSlotFixedColumns()[0]?.semanticKey ?? 'slot-level-1')),
        message: spellcastingProgressionValidationMessages.newProgressionRequiresGrant(),
      },
    ],
  }
}

export function validateSlotProgressionDraft(
  draft: TableBuilderFormValues,
  session: SlotProgressionBuilderSession,
): TableBuilderDraftValidationResult {
  const cellValidation = validateAuthoredCellDrafts(session.progression, draft)
  if (!cellValidation.valid) return cellValidation

  const authoredRows = mapAuthoredRowsFromDraft(session.progression, draft)
  const grantValidation = validatePositiveGrantRequirement(session, authoredRows)
  if (!grantValidation.valid) return grantValidation

  const mergedRows = mergeAuthoredSlotRowsWithDormant({
    progression: session.progression,
    frozenCap: session.frozenEffectiveMaxLevel,
    authoredRows,
    dormantRows: session.dormantRows,
  })

  const mergedValidation = validateMergedSlotProgressionRows({
    progression: session.progression,
    mergedRows,
    frozenCap: session.frozenEffectiveMaxLevel,
  })

  if (!mergedValidation.valid) {
    if (mergedValidation.hiddenLevel !== undefined) {
      const rowIndex = findDraftRowIndexByLevel(draft, session.frozenEffectiveMaxLevel)
      return {
        valid: false,
        errors: [
          {
            path:
              rowIndex !== undefined
                ? `rows.${rowIndex}.level`
                : `rows.${Math.max(0, draft.rows.length - 1)}.level`,
            message: mergedValidation.message,
          },
        ],
      }
    }

    if (session.progression.kind === 'pact') {
      const issues = collectPactRefinementIssues(mergedRows as PactSlotRow[])
      const mapped = issues
        .map((issue) => mapPactSlotIssueToFormPath(issue, draft, mergedRows as PactSlotRow[]))
        .filter((entry): entry is { path: string; message: string } => entry !== null)
      if (mapped.length > 0) return { valid: false, errors: mapped }
    } else {
      const issues = collectLeveledRefinementIssues(mergedRows as LeveledSlotRow[])
      const mapped = issues
        .map((issue) => mapLeveledSlotIssueToFormPath(issue, draft, mergedRows as LeveledSlotRow[]))
        .filter((entry): entry is { path: string; message: string } => entry !== null)
      if (mapped.length > 0) return { valid: false, errors: mapped }
    }

    return {
      valid: false,
      errors: [{ path: 'rows.0.level', message: mergedValidation.message }],
    }
  }

  return { valid: true }
}

export function validateLeveledSlotProgressionDraft(
  draft: TableBuilderFormValues,
): TableBuilderDraftValidationResult {
  const rows = mapAuthoredRowsFromDraft(
    {
      kind: 'leveled',
      id: '',
      label: '',
      extension: 'carryForward',
      recovery: { minimumRest: 'long' },
      rows: [],
    },
    draft,
  ) as LeveledSlotRow[]
  const issues = collectLeveledRefinementIssues(rows)
  const errors = issues
    .map((issue) => mapLeveledSlotIssueToFormPath(issue, draft, rows))
    .filter((entry): entry is { path: string; message: string } => entry !== null)

  if (errors.length === 0) return { valid: true }
  return { valid: false, errors }
}

export function validatePactSlotProgressionDraft(
  draft: TableBuilderFormValues,
): TableBuilderDraftValidationResult {
  const rows = mapAuthoredRowsFromDraft(
    {
      kind: 'pact',
      id: '',
      label: '',
      extension: 'carryForward',
      recovery: { minimumRest: 'short' },
      rows: [],
    },
    draft,
  ) as PactSlotRow[]
  const issues = collectPactRefinementIssues(rows)
  const errors = issues
    .map((issue) => mapPactSlotIssueToFormPath(issue, draft, rows))
    .filter((entry): entry is { path: string; message: string } => entry !== null)

  if (errors.length === 0) return { valid: true }
  return { valid: false, errors }
}

function resolveEditorRows(session: SlotProgressionBuilderSession, draft: TableBuilderFormValues) {
  const authoredRows = mapAuthoredRowsFromDraft(session.progression, draft)
  const semanticKeys = columnSemanticKeys(draft)
  const levels = authoredLevelSet(draft)

  return draft.rows
    .map((row) => {
      const level = parseLevelDraft(row.level ?? '')
      if (level === undefined) return undefined
      return resolveSlotProgressionEditorRowState({
        progression: session.progression,
        level,
        authoredLevels: levels,
        authoredRows,
        columnSemanticKeys: semanticKeys,
      })
    })
    .filter((row): row is NonNullable<typeof row> => row !== undefined)
}

export function buildSlotProgressionHostConfig(
  session: SlotProgressionBuilderSession,
): TableBuilderHostConfig {
  const allowedLevels = buildAllowedLevels(session.frozenEffectiveMaxLevel)
  const extendedProgression = resolveSlotProgressionExtendedProgression({
    frozenEffectiveMaxLevel: session.frozenEffectiveMaxLevel,
    maxCharacterLevel: session.maxCharacterLevel,
    extendedTierName: session.extendedTierName,
  })
  return {
    allowedKinds: ['levelProgression'],
    recommendedKind: 'levelProgression',
    allowedLevels,
    columns: 'fixed',
    rows: 'fixedLevels',
    resolveFixedColumns: () => resolveSlotProgressionFixedColumns(session.progression.kind),
    extendedProgression,
    previewHint: SLOT_PROGRESSION_PREVIEW_HINT_BY_EXTENSION[session.progression.extension],
    valuesHint: SLOT_PROGRESSION_VALUES_HINT,
    includeRowRestoreActions: true,
    resolveCommittedDraftLevels: (ctx) => authoredLevelSet(ctx.draft),
    resolveEditorRowStates: (ctx) =>
      resolveEditorRows(session, ctx.draft).map((row) => ({
        level: row.level,
        readOnly: row.readOnly,
      })),
    resolveRowPresentation: (ctx) => {
      const rows = resolveEditorRows(session, ctx.draft)
      const editorRow = rows.find((row) => row.level === ctx.level)
      if (editorRow === undefined) return undefined
      return { readOnly: editorRow.readOnly }
    },
    resolveCellPresentation: (ctx) => {
      const rows = resolveEditorRows(session, ctx.draft)
      const editorRow = rows.find((row) => row.level === ctx.level)
      if (editorRow === undefined) return undefined

      const placeholder = editorRow.displayPlaceholdersBySemanticKey[ctx.columnKey]
      const readOnly = editorRow.readOnly

      if (!isTableBuilderCellBlank(ctx.draftValue)) {
        return { readOnly }
      }

      return placeholder !== undefined ? { readOnly, placeholder } : { readOnly }
    },
    resolveRowRestoreAction: (ctx) => {
      const level = ctx.level
      if (level === undefined) return undefined
      const restoreKind = resolveSlotProgressionRestoreAction({
        level,
        authoredLevels: authoredLevelSet(ctx.draft),
      })
      const label = slotProgressionRestoreActionLabel(restoreKind, level)
      return {
        kind: restoreKind,
        ariaLabel: label,
        tooltip: label,
      } satisfies TableBuilderRowRestoreAction
    },
    resolveRowRestoreMutation: (ctx) => {
      const level = ctx.level
      if (level === undefined) return undefined
      const currentAuthored = [...(ctx.draft.authoredLevels ?? [])]
      const nextAuthored = new Set(currentAuthored)

      if (ctx.restoreAction.kind === 'revert') {
        nextAuthored.delete(level)
        const clearedCells = Object.fromEntries(ctx.draft.columns.map((column) => [column.key, '']))
        return {
          authoredLevels: [...nextAuthored].sort((left, right) => left - right),
          cells: clearedCells,
        }
      }

      nextAuthored.add(level)
      const authoredRows = mapAuthoredRowsFromDraft(session.progression, ctx.draft)
      const sparse = sparseSlotProgressionForResolve(session.progression, authoredRows)
      const resolved = resolveSlotRowAtLevel(sparse, level)
      const cells = Object.fromEntries(
        ctx.draft.columns.map((column) => [
          column.key,
          formatResolvedSlotCellPlaceholder(resolved, column.key),
        ]),
      )

      return {
        authoredLevels: [...nextAuthored].sort((left, right) => left - right),
        cells,
      }
    },
    resolveValuesNotice: (ctx) => {
      const notice = resolveSlotProgressionValuesNotice(authoredLevelSet(ctx.draft))
      return notice ?? undefined
    },
    validateDraftBeforeSave: (ctx) => validateSlotProgressionDraft(ctx.draft, session),
  }
}

export function buildLeveledSlotProgressionHostConfig(input: {
  effectiveMaxLevel: number
  maxCharacterLevel?: number
  extendedTierName?: string
}): TableBuilderHostConfig {
  return buildSlotProgressionHostConfig({
    progression: {
      id: 'preview',
      label: '',
      kind: 'leveled',
      extension: 'carryForward',
      recovery: { minimumRest: 'long' },
      rows: [],
    },
    frozenEffectiveMaxLevel: input.effectiveMaxLevel,
    maxCharacterLevel: input.maxCharacterLevel ?? 20,
    extendedTierName: input.extendedTierName,
    dormantRows: [],
    requirePositiveGrant: false,
  })
}

export function buildPactSlotProgressionHostConfig(input: {
  effectiveMaxLevel: number
  maxCharacterLevel?: number
  extendedTierName?: string
}): TableBuilderHostConfig {
  return buildSlotProgressionHostConfig({
    progression: {
      id: 'preview',
      label: '',
      kind: 'pact',
      extension: 'carryForward',
      recovery: { minimumRest: 'short' },
      rows: [],
    },
    frozenEffectiveMaxLevel: input.effectiveMaxLevel,
    maxCharacterLevel: input.maxCharacterLevel ?? 20,
    extendedTierName: input.extendedTierName,
    dormantRows: [],
    requirePositiveGrant: false,
  })
}

function seedLeveledSlotCell(
  level: number,
  columnKey: string,
  rowsByLevel: ReadonlyMap<number, readonly number[]>,
): string | undefined {
  const slots = rowsByLevel.get(level)
  if (slots === undefined) return undefined

  const match = columnKey.match(/^slot-level-(\d+)$/)
  if (match === null) return undefined

  const slotLevel = Number(match[1])
  const count = slots[slotLevel - 1]
  if (count === undefined) return undefined
  return String(count)
}

function seedPactSlotCell(
  level: number,
  columnKey: string,
  rowsByLevel: ReadonlyMap<number, PactSlotRow>,
): string | undefined {
  const row = rowsByLevel.get(level)
  if (row === undefined) return undefined

  return String(columnKey === PACT_SLOT_COUNT_COLUMN_KEY ? row.slotCount : row.slotLevel)
}

export function buildLeveledSlotProgressionDraft(input: {
  label: string
  effectiveMaxLevel: number
  seedRows?: readonly LeveledSlotRow[]
  authoredLevels?: readonly number[]
  maxCharacterLevel?: number
  extendedTierName?: string
}): TableBuilderFormValues {
  const config = buildLeveledSlotProgressionHostConfig(input)
  const rowsByLevel = new Map(
    input.seedRows?.map(
      (row) => [row.level, normalizeAuthoredLeveledSlotStorage(row.slots)] as const,
    ) ?? [],
  )
  const authoredLevels =
    input.authoredLevels ??
    (input.seedRows
      ? buildAuthoredLevelsFromProgressionRows({
          id: '',
          label: '',
          kind: 'leveled',
          extension: 'carryForward',
          recovery: { minimumRest: 'long' },
          rows: [...input.seedRows],
        })
      : [])

  const draft = createFixedLevelsTableBuilderDraft(config, {
    name: input.label,
    seedRowCells: (level, columnKey) => {
      if (!authoredLevels.includes(level)) return undefined
      return seedLeveledSlotCell(level, columnKey, rowsByLevel)
    },
  })

  return { ...draft, authoredLevels: [...authoredLevels] }
}

export function buildPactSlotProgressionDraft(input: {
  label: string
  effectiveMaxLevel: number
  seedRows?: readonly PactSlotRow[]
  authoredLevels?: readonly number[]
  maxCharacterLevel?: number
  extendedTierName?: string
}): TableBuilderFormValues {
  const config = buildPactSlotProgressionHostConfig(input)
  const rowsByLevel = new Map(input.seedRows?.map((row) => [row.level, row] as const) ?? [])
  const authoredLevels =
    input.authoredLevels ??
    (input.seedRows
      ? buildAuthoredLevelsFromProgressionRows({
          id: '',
          label: '',
          kind: 'pact',
          extension: 'carryForward',
          recovery: { minimumRest: 'short' },
          rows: [...input.seedRows],
        })
      : [])

  const draft = createFixedLevelsTableBuilderDraft(config, {
    name: input.label,
    seedRowCells: (level, columnKey) => {
      if (!authoredLevels.includes(level)) return undefined
      return seedPactSlotCell(level, columnKey, rowsByLevel)
    },
  })

  return { ...draft, authoredLevels: [...authoredLevels] }
}

export function mapLeveledSlotProgressionDraftToRows(
  draft: TableBuilderFormValues,
): LeveledSlotRow[] {
  const progression = {
    kind: 'leveled' as const,
    id: '',
    label: '',
    extension: 'carryForward' as const,
    recovery: { minimumRest: 'long' as const },
    rows: [],
  }
  return mapAuthoredRowsFromDraft(progression, draft) as LeveledSlotRow[]
}

export function mapPactSlotProgressionDraftToRows(draft: TableBuilderFormValues): PactSlotRow[] {
  const progression = {
    kind: 'pact' as const,
    id: '',
    label: '',
    extension: 'carryForward' as const,
    recovery: { minimumRest: 'short' as const },
    rows: [],
  }
  return mapAuthoredRowsFromDraft(progression, draft) as PactSlotRow[]
}

export function mapSlotProgressionDraftToRows(
  progression: SlotProgression,
  draft: TableBuilderFormValues,
): SlotProgression['rows'] {
  return mapAuthoredRowsFromDraft(progression, draft)
}

export function formatSlotProgressionMetadata(
  progression: SlotProgression,
  effectiveMaxLevel: number,
): string {
  const authoredMaxLevel = progression.rows.reduce((max, row) => Math.max(max, row.level), 0)
  const derivedCount = Math.max(0, effectiveMaxLevel - authoredMaxLevel)
  const kindLabel = progression.kind === 'pact' ? 'Pact' : 'Leveled'
  const parts = [`${effectiveMaxLevel} levels`]
  if (derivedCount > 0) {
    parts.push(`${derivedCount} level${derivedCount === 1 ? '' : 's'} derived`)
  }
  parts.push(kindLabel)
  return joinInlineMetadata(parts)
}

export function buildSlotProgressionDraft(
  progression: SlotProgression,
  input: {
    frozenEffectiveMaxLevel: number
    maxCharacterLevel?: number
    extendedTierName?: string
  },
): TableBuilderFormValues {
  const authoredLevels = buildAuthoredLevelsFromProgressionRows(progression)
  const seedInput = {
    label: progression.label,
    effectiveMaxLevel: input.frozenEffectiveMaxLevel,
    seedRows: progression.rows,
    authoredLevels,
    maxCharacterLevel: input.maxCharacterLevel,
    extendedTierName: input.extendedTierName,
  }

  if (progression.kind === 'pact') {
    return buildPactSlotProgressionDraft(seedInput)
  }

  return buildLeveledSlotProgressionDraft(seedInput)
}

export function createSlotProgressionBuilderSession(input: {
  progression: SlotProgression
  frozenEffectiveMaxLevel: number
  maxCharacterLevel: number
  extendedTierName?: string
  requirePositiveGrant?: boolean
}): SlotProgressionBuilderSession {
  return {
    progression: input.progression,
    frozenEffectiveMaxLevel: input.frozenEffectiveMaxLevel,
    maxCharacterLevel: input.maxCharacterLevel,
    extendedTierName: input.extendedTierName,
    dormantRows: input.progression.rows.filter((row) => row.level > input.frozenEffectiveMaxLevel),
    requirePositiveGrant: input.requirePositiveGrant ?? false,
  }
}

export function applySlotProgressionDraft(
  progression: SlotProgression,
  draft: TableBuilderFormValues,
  session: SlotProgressionBuilderSession,
): SlotProgression {
  const authoredRows = mapAuthoredRowsFromDraft(progression, draft)
  const mergedRows = mergeAuthoredSlotRowsWithDormant({
    progression,
    frozenCap: session.frozenEffectiveMaxLevel,
    authoredRows,
    dormantRows: session.dormantRows,
  })

  return {
    ...progression,
    rows: mergedRows,
  }
}

export const SLOT_PROGRESSION_RECOVERY_OPTIONS = [
  {
    value: 'long' as const satisfies RestKind,
    label: formatRestRecoveryLabel({ minimumRest: 'long' }),
  },
  {
    value: 'short' as const satisfies RestKind,
    label: formatRestRecoveryLabel({ minimumRest: 'short' }),
  },
] as const

export function defaultSlotProgressionRecovery(kind: SlotProgressionTableKind): RestRecovery {
  return kind === 'pact' ? { minimumRest: 'short' } : { minimumRest: 'long' }
}

export function applySlotProgressionRecovery(
  progression: SlotProgression,
  recovery: RestRecovery,
): SlotProgression {
  return { ...progression, recovery }
}

type EmptySlotProgressionShell = SlotProgression & { rows: [] }

export const SLOT_PROGRESSION_FORMAT_RADIO_OPTIONS = [
  {
    value: 'leveled' as const satisfies SlotProgressionTableKind,
    label: 'By spell level',
    description: 'Enter separate counts for each spell level, like Full caster or Half caster.',
  },
  {
    value: 'pact' as const satisfies SlotProgressionTableKind,
    label: 'One shared spell level',
    description: 'Enter a slot count and the level of all those slots, like Pact Magic.',
  },
] as const

export function formatSlotProgressionFormatLabel(kind: SlotProgressionTableKind): string {
  return kind === 'pact' ? 'One shared spell level' : 'By spell level'
}

export function allocateCustomSlotProgressionId(existingIds: readonly string[]): string {
  const existing = new Set(existingIds)
  for (let attempt = 0; attempt < 32; attempt += 1) {
    const id = `custom:${crypto.randomUUID()}`
    if (!existing.has(id)) return id
  }
  return `custom:${crypto.randomUUID()}-${Date.now()}`
}

export function isDuplicateSlotProgressionLabel(
  label: string,
  progressions: readonly SlotProgression[],
  excludeId?: string,
): boolean {
  const normalized = label.trim().toLowerCase()
  if (normalized === '') return false
  return progressions.some(
    (entry) => entry.id !== excludeId && entry.label.trim().toLowerCase() === normalized,
  )
}

export function slotProgressionDraftHasAuthoredTableWork(draft: TableBuilderFormValues): boolean {
  if ((draft.authoredLevels?.length ?? 0) > 0) return true
  for (const row of draft.rows) {
    for (const value of Object.values(row.cells)) {
      if (typeof value === 'string' && !isTableBuilderCellBlank(value)) return true
    }
  }
  return false
}

export function createEmptySlotProgressionTableDraft(input: {
  progression: SlotProgression
  frozenEffectiveMaxLevel: number
  maxCharacterLevel: number
  extendedTierName?: string
}): TableBuilderFormValues {
  const session = createSlotProgressionBuilderSession({
    progression: input.progression,
    frozenEffectiveMaxLevel: input.frozenEffectiveMaxLevel,
    maxCharacterLevel: input.maxCharacterLevel,
    extendedTierName: input.extendedTierName,
    requirePositiveGrant: false,
  })
  const config = buildSlotProgressionHostConfig(session)
  const draft = createFixedLevelsTableBuilderDraft(config, {
    name: input.progression.label,
    seedRowCells: () => undefined,
  })
  return { ...draft, authoredLevels: [] }
}

export function createCustomSlotProgression(input: {
  id: string
  label: string
  kind: SlotProgressionTableKind
  recovery?: RestRecovery
}): EmptySlotProgressionShell {
  const recovery = input.recovery ?? defaultSlotProgressionRecovery(input.kind)
  if (input.kind === 'pact') {
    return {
      id: input.id,
      label: input.label,
      kind: 'pact',
      extension: 'carryForward',
      recovery,
      rows: [],
    }
  }

  return {
    id: input.id,
    label: input.label,
    kind: 'leveled',
    extension: 'carryForward',
    recovery,
    rows: [],
  }
}

export { slotProgressionsStructurallyEqual }
