import type { ProgressionExtension } from '../../../vocab/spell/progression-extension'
import { ABSOLUTE_MAX_CHARACTER_LEVEL } from '../../../primitives/level'
import { parseGroupedNumber } from '../../../primitives/number-format'
import { validateExtendedMaxLevel } from '../../campaign-level-validation'

import { normalizeSlotCounts } from './lookup'
import {
  resolveSlotRowAtLevel,
  type ResolvedLeveledSlotRow,
  type ResolvedPactSlotRow,
  type ResolvedSlotRow,
} from './resolve-slots'
import { spellcastingProgressionValidationMessages } from './messages'
import {
  MAX_SPELL_SLOT_LEVEL,
  type LeveledSlotRow,
  type PactSlotRow,
  type SlotProgression,
} from './slot-progression'
import { refineLeveledSlotRows, refinePactSlotRows } from './validation'
import type { z } from 'zod'

export type SlotProgressionRestoreAction = 'override' | 'revert'

export function slotProgressionRestoreActionLabel(
  action: SlotProgressionRestoreAction,
  level: number,
): string {
  if (action === 'override') return `Override level ${level}`
  return 'Revert to inherited values'
}

export type SlotProgressionEditorRowState = {
  level: number
  readOnly: boolean
  restoreAction?: SlotProgressionRestoreAction
  displayPlaceholdersBySemanticKey: Readonly<Record<string, string>>
  progressionError?: string
  hiddenBoundaryError?: string
}

export type ResolveSlotProgressionBuilderCapInput = {
  maxCharacterLevel: number
  extendedProgressionEnabled: boolean
  extendedMaxLevel?: number
  extendedTierName?: string
}

export type ResolveSlotProgressionBuilderCapResult =
  | { ok: true; effectiveMaxLevel: number; extendedTierName?: string }
  | { ok: false }

/** Effective cap for the slot table builder — does not substitute standard max on invalid extended config. */
export function resolveSlotProgressionBuilderCap(
  input: ResolveSlotProgressionBuilderCapInput,
): ResolveSlotProgressionBuilderCapResult {
  if (!input.extendedProgressionEnabled) {
    return { ok: true, effectiveMaxLevel: input.maxCharacterLevel }
  }

  const extendedMax = input.extendedMaxLevel
  if (extendedMax === undefined || !Number.isInteger(extendedMax)) {
    return { ok: false }
  }
  if (extendedMax > ABSOLUTE_MAX_CHARACTER_LEVEL) {
    return { ok: false }
  }

  const validation = validateExtendedMaxLevel(input.maxCharacterLevel, extendedMax)
  if (!validation.valid) {
    return { ok: false }
  }

  const tierName = input.extendedTierName?.trim()
  if (!tierName) {
    return { ok: false }
  }

  return { ok: true, effectiveMaxLevel: extendedMax, extendedTierName: tierName }
}

export const SLOT_PROGRESSION_SECTION_CAPTION =
  'Fix the character level cap under Progression before editing slot tables.'

export function buildAuthoredLevelsFromProgressionRows(
  progression: SlotProgression,
): readonly number[] {
  return [...progression.rows].map((row) => row.level).sort((left, right) => left - right)
}

export function resolveSlotProgressionRestoreAction(input: {
  level: number
  authoredLevels: ReadonlySet<number>
}): SlotProgressionRestoreAction {
  if (input.authoredLevels.has(input.level)) return 'revert'
  return 'override'
}

const LEVELED_SLOT_KEY = /^slot-level-(\d+)$/

export function formatResolvedLeveledSlotCellPlaceholder(
  resolved: ResolvedLeveledSlotRow,
  slotLevel: number,
): string {
  if (resolved.provenance === 'unresolved') return '—'
  const slots = normalizeSlotCounts(resolved.slots)
  const count = slots[slotLevel - 1] ?? 0
  return String(count)
}

export function formatResolvedPactSlotCellPlaceholder(
  resolved: ResolvedPactSlotRow,
  semanticKey: string,
): string {
  if (resolved.provenance === 'unresolved') return '—'
  if (semanticKey === 'pact-slot-count') return String(resolved.slotCount)
  if (semanticKey === 'pact-slot-level') {
    return resolved.slotLevel === 0 ? '0' : String(resolved.slotLevel)
  }
  return '—'
}

export function formatResolvedSlotCellPlaceholder(
  resolved: ResolvedSlotRow,
  semanticKey: string,
): string {
  if (resolved.kind === 'pact') {
    return formatResolvedPactSlotCellPlaceholder(resolved, semanticKey)
  }

  const match = semanticKey.match(LEVELED_SLOT_KEY)
  if (match === null) return '—'
  return formatResolvedLeveledSlotCellPlaceholder(resolved, Number(match[1]))
}

export function sparseSlotProgressionForResolve(
  progression: Pick<SlotProgression, 'kind' | 'extension' | 'recovery' | 'id' | 'label'>,
  authoredRows: readonly LeveledSlotRow[] | readonly PactSlotRow[],
): SlotProgression {
  if (progression.kind === 'pact') {
    return {
      ...progression,
      kind: 'pact',
      rows: [...authoredRows] as PactSlotRow[],
    }
  }
  return {
    ...progression,
    kind: 'leveled',
    rows: [...authoredRows] as LeveledSlotRow[],
  }
}

export type SlotProgressionPreviewHintByExtension = Record<ProgressionExtension, string>

export const SLOT_PROGRESSION_PREVIEW_HINT_BY_EXTENSION: SlotProgressionPreviewHintByExtension = {
  carryForward: 'Untouched levels keep the previous grant.',
  zero: 'Untouched levels after the last grant have no slots.',
  explicit:
    'Untouched levels after the last grant need slots before this configuration can be saved.',
}

export type SlotProgressionValuesNotice = { title: string; description: string } | undefined

export function resolveSlotProgressionValuesNotice(
  authoredLevels: ReadonlySet<number>,
): SlotProgressionValuesNotice {
  if (authoredLevels.size > 0) return undefined
  return {
    title: 'Enter the first granting level',
    description:
      'Override a level to enter slot counts. Later levels keep that grant until you override them.',
  }
}

export type ParseSlotCountCellResult =
  | { kind: 'blank' }
  | { kind: 'invalid' }
  | { kind: 'value'; value: number }

/** Strict parse for slot builder cells — rejects non-integers and negatives before coercion. */
export function parseSlotCountCellStrict(raw: string | undefined): ParseSlotCountCellResult {
  if (raw === undefined || raw.trim() === '') return { kind: 'blank' }
  const parsed = parseGroupedNumber(raw)
  if (parsed === undefined || !Number.isInteger(parsed) || parsed < 0) {
    return { kind: 'invalid' }
  }
  return { kind: 'value', value: parsed }
}

export type PactCellDraftValidity = 'valid' | 'invalid' | 'intentionalZero'

export function classifyPactCellDraftPair(
  slotCountRaw: string | undefined,
  slotLevelRaw: string | undefined,
): PactCellDraftValidity {
  const count = parseSlotCountCellStrict(slotCountRaw)
  const level = parseSlotCountCellStrict(slotLevelRaw)

  if (count.kind === 'invalid' || level.kind === 'invalid') return 'invalid'

  const countBlank = count.kind === 'blank'
  const levelBlank = level.kind === 'blank'

  if (countBlank && levelBlank) return 'valid'
  if (countBlank !== levelBlank) return 'invalid'

  const countValue = count.kind === 'value' ? count.value : 0
  const levelValue = level.kind === 'value' ? level.value : 0

  if (countValue === 0 && levelValue === 0) return 'intentionalZero'
  if (countValue > 0 && levelValue >= 1 && levelValue <= MAX_SPELL_SLOT_LEVEL) return 'valid'
  return 'invalid'
}

export function leveledRowHasPositiveGrant(slots: readonly number[]): boolean {
  return normalizeSlotCounts(slots).some((count) => count > 0)
}

export function pactRowHasPositiveGrant(row: PactSlotRow): boolean {
  return row.slotCount > 0 && row.slotLevel >= 1
}

function collectRefinementIssues(
  progression: SlotProgression,
  rows: SlotProgression['rows'],
): Array<{ path: (string | number)[]; message: string }> {
  const issues: Array<{ path: (string | number)[]; message: string }> = []
  const ctx = {
    addIssue: (issue: { message: string; path?: (string | number)[] }) => {
      issues.push({ path: issue.path ?? [], message: issue.message })
    },
  } as unknown as z.RefinementCtx

  if (progression.kind === 'pact') {
    refinePactSlotRows(rows as PactSlotRow[], ctx, ['rows'])
  } else {
    refineLeveledSlotRows(rows as LeveledSlotRow[], ctx, ['rows'])
  }
  return issues
}

export function validateMergedSlotProgressionRows(input: {
  progression: SlotProgression
  mergedRows: SlotProgression['rows']
  frozenCap: number
}): { valid: true } | { valid: false; hiddenLevel?: number; message: string } {
  const issues = collectRefinementIssues(input.progression, input.mergedRows)
  if (issues.length === 0) return { valid: true }

  const first = issues[0]!
  const rowIndex = first.path[1]
  if (typeof rowIndex !== 'number') {
    return { valid: false, message: first.message }
  }

  const row = input.mergedRows[rowIndex]
  if (row !== undefined && row.level > input.frozenCap) {
    return {
      valid: false,
      hiddenLevel: row.level,
      message: spellcastingProgressionValidationMessages.hiddenSlotRowRequiresHigherCap({
        level: row.level,
      }),
    }
  }

  return { valid: false, message: first.message }
}

export function mergeAuthoredSlotRowsWithDormant(input: {
  progression: SlotProgression
  frozenCap: number
  authoredRows: readonly LeveledSlotRow[]
  dormantRows: readonly LeveledSlotRow[]
}): LeveledSlotRow[]
export function mergeAuthoredSlotRowsWithDormant(input: {
  progression: SlotProgression
  frozenCap: number
  authoredRows: readonly PactSlotRow[]
  dormantRows: readonly PactSlotRow[]
}): PactSlotRow[]
export function mergeAuthoredSlotRowsWithDormant(input: {
  progression: SlotProgression
  frozenCap: number
  authoredRows: readonly (LeveledSlotRow | PactSlotRow)[]
  dormantRows: readonly (LeveledSlotRow | PactSlotRow)[]
}): (LeveledSlotRow | PactSlotRow)[] {
  const activeLevels = new Set(input.authoredRows.map((row) => row.level))
  const dormant = input.dormantRows.filter(
    (row) => row.level > input.frozenCap && !activeLevels.has(row.level),
  )
  return [...input.authoredRows, ...dormant].sort((left, right) => left.level - right.level)
}

/** Persist authored slot arrays — trim trailing zeros but keep explicit all-zero grants. */
export function normalizeAuthoredLeveledSlotStorage(slots: readonly number[]): number[] {
  const trimmed = normalizeSlotCounts(slots)
  if (trimmed.length > 0) return trimmed
  if (slots.length === 0) return []
  return [...slots]
}

export function normalizeAuthoredLeveledSlotRowFromDraft(
  level: number,
  columnKeys: readonly string[],
  cells: Record<string, string | undefined>,
): LeveledSlotRow {
  const slots: number[] = []
  let lastExplicitSlotLevel = 0

  for (const key of columnKeys) {
    const match = key.match(LEVELED_SLOT_KEY)
    if (match === null) continue

    const slotLevel = Number(match[1])
    const parsed = parseSlotCountCellStrict(cells[key])
    if (parsed.kind !== 'value') continue

    while (slots.length < slotLevel) {
      slots.push(0)
    }
    slots[slotLevel - 1] = parsed.value
    lastExplicitSlotLevel = Math.max(lastExplicitSlotLevel, slotLevel)
  }

  const authoredSlots = lastExplicitSlotLevel === 0 ? [] : slots.slice(0, lastExplicitSlotLevel)

  return { level, slots: normalizeAuthoredLeveledSlotStorage(authoredSlots) }
}

export function normalizeAuthoredPactSlotRowFromDraft(
  level: number,
  cells: Record<string, string | undefined>,
): PactSlotRow | 'invalid' {
  const validity = classifyPactCellDraftPair(cells['pact-slot-count'], cells['pact-slot-level'])
  if (validity === 'invalid') return 'invalid'

  const count = parseSlotCountCellStrict(cells['pact-slot-count'])
  const slotLevel = parseSlotCountCellStrict(cells['pact-slot-level'])
  return {
    level,
    slotCount: count.kind === 'value' ? count.value : 0,
    slotLevel: slotLevel.kind === 'value' ? slotLevel.value : 0,
  }
}

export function resolveSlotProgressionEditorRowState(input: {
  progression: SlotProgression
  level: number
  authoredLevels: ReadonlySet<number>
  authoredRows: readonly LeveledSlotRow[] | readonly PactSlotRow[]
  columnSemanticKeys: readonly string[]
}): SlotProgressionEditorRowState {
  const sparse = sparseSlotProgressionForResolve(input.progression, input.authoredRows)
  const resolved = resolveSlotRowAtLevel(sparse, input.level)
  const readOnly = !input.authoredLevels.has(input.level)
  const restoreAction = resolveSlotProgressionRestoreAction({
    level: input.level,
    authoredLevels: input.authoredLevels,
  })

  const displayPlaceholdersBySemanticKey = Object.fromEntries(
    input.columnSemanticKeys.map((semanticKey) => [
      semanticKey,
      formatResolvedSlotCellPlaceholder(resolved, semanticKey),
    ]),
  )

  return {
    level: input.level,
    readOnly,
    restoreAction,
    displayPlaceholdersBySemanticKey,
  }
}

export function slotProgressionsStructurallyEqual(
  left: readonly SlotProgression[],
  right: readonly SlotProgression[],
): boolean {
  if (left.length !== right.length) return false
  const rightById = new Map(right.map((entry) => [entry.id, entry]))
  for (const entry of left) {
    const other = rightById.get(entry.id)
    if (other === undefined) return false
    if (JSON.stringify(entry) !== JSON.stringify(other)) return false
  }
  return true
}
