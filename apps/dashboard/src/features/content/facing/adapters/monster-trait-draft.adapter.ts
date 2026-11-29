import { classifyMonsterTraitDraftRow, type ClassifiedMonsterTraitDraftRow } from '@rpg/contracts'

import {
  normalizeRollFormValue,
  type RollFormShape,
} from '../../lib/forms/mechanics/roll-form-values'
import { MONSTER_FORM_AVAILABILITY_FIELD } from '../../monsters/lib/forms/monster-form-availability-fields'
import { hydrateMonsterTraitFormRow } from '../../monsters/lib/traits/monster-trait-form-hydration'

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

function coerceDamageTypeId(value: unknown): unknown {
  if (Array.isArray(value)) {
    const first = value.find((entry) => typeof entry === 'string' && entry.trim().length > 0)
    return typeof first === 'string' ? first : undefined
  }
  return value
}

function coerceRollField(value: unknown): unknown {
  if (!isRecord(value)) return value
  const normalized = normalizeRollFormValue(value as RollFormShape)
  return normalized ?? value
}

function coerceMonsterTraitWatchShape(row: Record<string, unknown>): Record<string, unknown> {
  const next = { ...row }
  if ('damageTypeId' in next) {
    next.damageTypeId = coerceDamageTypeId(next.damageTypeId)
  }
  for (const name of PRESET_ROLL_FIELD_NAMES) {
    if (name in next) {
      next[name] = coerceRollField(next[name])
    }
  }
  if (Array.isArray(next.relationships)) {
    next.relationships = next.relationships.filter(
      (entry): entry is string => typeof entry === 'string',
    )
  }
  if (Array.isArray(next.interruptedByDamageTypes)) {
    next.interruptedByDamageTypes = next.interruptedByDamageTypes.filter(
      (entry): entry is string => typeof entry === 'string',
    )
  }
  return next
}

/** Normalizes watched monster trait rows for classification and rules preview. */
export function prepareMonsterTraitDraftRow(row: unknown): unknown {
  if (!isRecord(row)) return row
  const hydrated = hydrateMonsterTraitFormRow(row)
  if (!isRecord(hydrated)) return hydrated
  return coerceMonsterTraitWatchShape(stripMonsterTraitFormOnlyKeys(hydrated))
}

export function adaptMonsterTraitDraftRow(row: unknown): ClassifiedMonsterTraitDraftRow {
  return classifyMonsterTraitDraftRow(prepareMonsterTraitDraftRow(row))
}
