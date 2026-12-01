import { classifyMonsterTraitDraftRow, type ClassifiedMonsterTraitDraftRow } from '@rpg/contracts'

import { persistAuthoringRollDraft } from '../../lib/forms/mechanics/roll-form-values'
import { MONSTER_FORM_AVAILABILITY_FIELD } from '../../monsters/lib/forms/monster-form-availability-fields'
const MONSTER_TRAIT_FORM_ONLY_KEYS = [MONSTER_FORM_AVAILABILITY_FIELD] as const

const PRESET_ROLL_FIELD_NAMES = ['damageRoll', 'objectEndDamage'] as const

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function stripMonsterTraitFormOnlyKeys(row: Record<string, unknown>): Record<string, unknown> {
  const next = { ...row }
  for (const key of MONSTER_TRAIT_FORM_ONLY_KEYS) {
    delete next[key]
  }
  return next
}

function coerceRollField(value: unknown): unknown {
  if (!isRecord(value)) return value
  const persisted = persistAuthoringRollDraft(value)
  if (persisted === undefined) return value
  return persisted
}

function coerceTraitPresetSaveDraft(save: Record<string, unknown>): Record<string, unknown> {
  const next = { ...save }
  const method = next.method
  if (isRecord(method) && method.ability === '') {
    delete method.ability
    next.method = method
  }
  return next
}

function coerceMonsterTraitWatchShape(row: Record<string, unknown>): Record<string, unknown> {
  const next = { ...row }
  for (const name of PRESET_ROLL_FIELD_NAMES) {
    if (name in next) {
      next[name] = coerceRollField(next[name])
    }
  }
  if (row.definitionId === 'death-burst' && isRecord(next.save)) {
    next.save = coerceTraitPresetSaveDraft(next.save)
  }
  return next
}

/** Normalizes watched monster trait rows for classification and rules preview. */
export function prepareMonsterTraitDraftRow(row: unknown): unknown {
  if (!isRecord(row)) return row
  return coerceMonsterTraitWatchShape(stripMonsterTraitFormOnlyKeys(row))
}

export function adaptMonsterTraitDraftRow(row: unknown): ClassifiedMonsterTraitDraftRow {
  return classifyMonsterTraitDraftRow(prepareMonsterTraitDraftRow(row))
}
