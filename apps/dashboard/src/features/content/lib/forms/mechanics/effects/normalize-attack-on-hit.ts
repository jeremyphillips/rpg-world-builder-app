import type { ProvenanceAccumulator } from '../../shells/submit/pipeline/accumulate-prepared-write-provenance.lib'
import { recordArrayCompaction } from '../../shells/submit/pipeline/accumulate-prepared-write-provenance.lib'

import { applyEffectEndAuthoringToRow } from './normalize-effect-end-authoring'
import { persistAuthoringRollDraft } from './roll-form-values'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function rollHasInput(roll: unknown): boolean {
  if (!isRecord(roll)) return false
  if (typeof roll.flat === 'number') return true
  const dice = roll.dice
  if (!isRecord(dice)) return false
  return typeof dice.count === 'number' || typeof dice.faces === 'number'
}

export function effectRowHasInput(row: unknown): boolean {
  if (!isRecord(row)) return false
  if (typeof row.kind === 'string') return true
  if (row.damageType !== undefined || row.conditionId !== undefined) return true
  if (typeof row.description === 'string') return true
  if (typeof row.effectEndOption === 'string' && row.effectEndOption.length > 0) return true
  if (isRecord(row.end) && Object.keys(row.end).length > 0) return true
  return rollHasInput(row.roll)
}

/** Keeps fields that belong to the selected kind. A row with no kind stays as authored. */
export function effectRowForKind(row: Record<string, unknown>): Record<string, unknown> {
  const description = row.description
  if (row.kind === 'damage') {
    const rollField =
      row.roll !== undefined
        ? (() => {
            const persisted = persistAuthoringRollDraft(row.roll)
            return persisted === undefined ? {} : { roll: persisted }
          })()
        : {}
    return {
      kind: 'damage',
      ...rollField,
      ...(row.damageType !== undefined ? { damageType: row.damageType } : {}),
      ...(description !== undefined ? { description } : {}),
    }
  }
  if (row.kind === 'condition') {
    const normalized = { ...row }
    applyEffectEndAuthoringToRow(normalized)
    return {
      kind: 'condition',
      ...(normalized.conditionId !== undefined ? { conditionId: normalized.conditionId } : {}),
      ...(normalized.end !== undefined ? { end: normalized.end } : {}),
      ...(description !== undefined ? { description } : {}),
    }
  }
  if (row.kind === 'note') {
    return {
      kind: 'note',
      ...(description !== undefined ? { description } : {}),
    }
  }
  return row
}

export type NormalizeAttackOnHitDraftOptions = {
  provenance?: ProvenanceAccumulator
  effectsPath?: string
}

/**
 * Drops an untouched on-hit shell. A started row stays, including an incomplete one.
 * Returns `undefined` when the on-hit object should be omitted from the payload.
 */
export function normalizeAttackOnHitDraft(
  onHit: unknown,
  options?: NormalizeAttackOnHitDraftOptions,
): Record<string, unknown> | undefined {
  if (!isRecord(onHit)) return undefined
  const rows = onHit.effects
  if (!Array.isArray(rows)) return undefined

  const { provenance, effectsPath } = options ?? {}
  if (provenance && effectsPath) {
    recordArrayCompaction(provenance, effectsPath, rows.length, (index) =>
      effectRowHasInput(rows[index]),
    )
  }

  const authored = rows
    .filter(effectRowHasInput)
    .map((row) => effectRowForKind(row as Record<string, unknown>))

  if (authored.length === 0) return undefined

  return { effects: authored }
}

export function applyNormalizedAttackOnHitDraft(
  target: Record<string, unknown>,
  options?: NormalizeAttackOnHitDraftOptions,
): void {
  if (!('onHit' in target)) return
  const normalized = normalizeAttackOnHitDraft(target.onHit, options)
  if (normalized) target.onHit = normalized
  else delete target.onHit
}
