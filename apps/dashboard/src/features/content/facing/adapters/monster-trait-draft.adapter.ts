import {
  areaGeometryDraftSchema,
  classifyMonsterTraitDraftRow,
  normalizeSaveResolutionDraft,
  savingThrowResolutionDraftSchema,
  type ClassifiedMonsterTraitDraftRow,
} from '@rpg/contracts'

import { persistAuthoringRollDraft } from '../../lib/forms/mechanics/effects/roll-form-values'
import { MONSTER_FORM_AVAILABILITY_FIELD } from '../../monsters/lib/creature-forms/monster-form-availability-fields'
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

function coerceResolutionEffectDraftRow(effect: unknown): unknown {
  if (!isRecord(effect)) return effect
  const roll = effect.roll === undefined ? undefined : coerceRollField(effect.roll)
  const damageType =
    typeof effect.damageType === 'string' && effect.damageType.trim().length > 0
      ? effect.damageType
      : undefined
  return {
    id: effect.id,
    kind: effect.kind,
    ...(roll === undefined ? {} : { roll }),
    ...(damageType === undefined ? {} : { damageType }),
  }
}

function coerceTraitPresetSaveAreaOfEffect(areaOfEffect: unknown): unknown {
  const parsed = areaGeometryDraftSchema.safeParse(areaOfEffect)
  return parsed.success ? parsed.data : areaOfEffect
}

function coerceTraitPresetResolutionDraft(
  resolution: Record<string, unknown>,
  deathBurst: boolean,
): Record<string, unknown> {
  let next = normalizeSaveResolutionDraft(
    resolution,
    {
      namespace: 'creature-trait',
      definitionId: deathBurst ? 'death-burst' : 'save',
      familyId: deathBurst ? 'death-burst' : undefined,
    },
    {
      seedTarget: true,
      completeGeometry: true,
      normalizeMethod: true,
      normalizeOutcomes: !deathBurst,
    },
  )
  if (next.areaOfEffect !== undefined) {
    next = { ...next, areaOfEffect: coerceTraitPresetSaveAreaOfEffect(next.areaOfEffect) }
  }
  const method = next.method
  if (isRecord(method) && method.ability === '') {
    const methodNext = { ...method }
    delete methodNext.ability
    next = { ...next, method: methodNext }
  }
  if (Array.isArray(next.effects)) {
    next = { ...next, effects: next.effects.map(coerceResolutionEffectDraftRow) }
  }

  const projected = savingThrowResolutionDraftSchema.safeParse(next)
  return projected.success ? (projected.data as Record<string, unknown>) : next
}

function coerceMonsterTraitWatchShape(row: Record<string, unknown>): Record<string, unknown> {
  const next = { ...row }
  for (const name of PRESET_ROLL_FIELD_NAMES) {
    if (name in next) {
      next[name] = coerceRollField(next[name])
    }
  }
  if ((row.definitionId === 'death-burst' || row.kind === 'save') && isRecord(next.resolution)) {
    next.resolution = coerceTraitPresetResolutionDraft(
      next.resolution,
      row.definitionId === 'death-burst',
    )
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
