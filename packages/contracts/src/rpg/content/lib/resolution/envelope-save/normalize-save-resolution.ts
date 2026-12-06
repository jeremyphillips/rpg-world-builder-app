import { ABILITY_CALCULATION_PROFICIENCY_DEFAULT } from '../../ability-reference/ability-reference-schema'
import { completeAreaGeometry } from '../../../../primitives/area-geometry'
import { DEFAULT_RESOLUTION_TARGET, type ResolutionOutcome } from '../envelope/schema'
import { normalizeOutcomeOrder, stripEmptyOutcomeSlots } from '../outcomes/outcome-slots'
import {
  getSaveMechanicalDescriptor,
  type SaveMechanicalDescriptorKey,
} from './save-mechanical-descriptor'

type SaveResolution = {
  selectionMode?: unknown
  target?: unknown
  origin?: unknown
  areaOfEffect?: unknown
  occupantRequirements?: unknown
  method?: unknown
  outcomes?: unknown
  effects?: unknown
}

const INACTIVE_SAVE_RESOLUTION_FIELDS = {
  self: Object.freeze(['target', 'origin'] as const),
  targets: Object.freeze(['areaOfEffect', 'origin', 'occupantRequirements'] as const),
} satisfies Record<'self' | 'targets', readonly (keyof SaveResolution)[]>

export function inactiveSaveResolutionFields(selectionMode: 'self' | 'targets') {
  return INACTIVE_SAVE_RESOLUTION_FIELDS[selectionMode]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/** Normalizes editable envelopes using their owning attachment, preserving incomplete inputs. */
export function normalizeSaveResolutionDraft<T extends SaveResolution>(
  resolution: T,
  attachment: SaveMechanicalDescriptorKey,
  options: {
    seedTarget?: boolean
    completeGeometry?: boolean
    normalizeMethod?: boolean
    normalizeOutcomes?: boolean
  } = {},
): T {
  const capability = getSaveMechanicalDescriptor(attachment)
  if (capability?.presentation !== 'envelope') return resolution

  if (options.normalizeOutcomes) resolution = normalizeSaveOutcomeDraft(resolution)
  const method = resolution.method
  const prepared =
    options.normalizeMethod &&
    isRecord(method) &&
    method.kind === 'saving-throw' &&
    isRecord(method.dcSource)
      ? {
          ...resolution,
          method: { ...method, dcSource: normalizeSaveMethodDcSourceDraft(method.dcSource) },
        }
      : resolution

  const selectionMode = capability.targeting === 'area-from-self' ? 'self' : prepared.selectionMode
  if (selectionMode !== 'self' && selectionMode !== 'targets') return prepared

  const next = { ...prepared, selectionMode }
  for (const field of inactiveSaveResolutionFields(selectionMode)) delete next[field]
  if (selectionMode === 'self') {
    if (options.completeGeometry) {
      const complete = completeAreaGeometry(next.areaOfEffect)
      if (complete) next.areaOfEffect = complete
    }
  } else if (options.seedTarget && !isRecord(next.target)) {
    next.target = { ...DEFAULT_RESOLUTION_TARGET }
  }
  return next
}

function coerceCastingAbilityToReference(
  castingAbility: unknown,
): Record<string, unknown> | undefined {
  if (!isRecord(castingAbility)) return undefined
  if (castingAbility.kind === 'ability' && typeof castingAbility.ability === 'string') {
    return { kind: 'ability', ability: castingAbility.ability }
  }
  if (castingAbility.kind === 'shared' && typeof castingAbility.entryId === 'string') {
    return { kind: 'shared', entryId: castingAbility.entryId }
  }
  return undefined
}

function pruneInactiveSaveDcSource(source: Record<string, unknown>): Record<string, unknown> {
  const next: Record<string, unknown> = { ...source }
  if (next.kind === 'fixed') {
    delete next.reference
    delete next.proficient
    delete next.castingAbility
    delete next.ability
    return next
  }
  if (next.kind === 'ability') {
    delete next.dc
    delete next.castingAbility
    delete next.ability
    return next
  }
  delete next.reference
  delete next.proficient
  delete next.castingAbility
  delete next.ability
  return next
}

function normalizeSaveMethodDcSourceDraft(
  source: Record<string, unknown>,
): Record<string, unknown> {
  const next = { ...source }
  if (next.kind === 'spellcasting') {
    next.kind = 'ability'
    const reference = coerceCastingAbilityToReference(next.castingAbility)
    if (reference) next.reference = reference
    if (typeof next.proficient !== 'boolean') next.proficient = true
    delete next.castingAbility
    delete next.ability
  } else if (next.kind === 'ability') {
    if (!isRecord(next.reference) && typeof next.ability === 'string') {
      next.reference = { kind: 'ability', ability: next.ability }
      delete next.ability
    }
    if (isRecord(next.reference) && typeof next.proficient !== 'boolean') {
      next.proficient = ABILITY_CALCULATION_PROFICIENCY_DEFAULT
    }
  }
  return pruneInactiveSaveDcSource(next)
}

function referencedEffectIds(outcomes: readonly unknown[]): Set<string> {
  const referenced = new Set<string>()
  for (const outcome of outcomes) {
    if (!isRecord(outcome)) continue
    const lists = [outcome.effects]
    if (isRecord(outcome.repeatSave) && isRecord(outcome.repeatSave.secondFailure)) {
      lists.push(outcome.repeatSave.secondFailure.effects)
    }
    for (const list of lists) {
      if (!Array.isArray(list)) continue
      for (const entry of list) {
        if (!isRecord(entry) || entry.kind !== 'effect-reference') continue
        if (typeof entry.effectId === 'string') referenced.add(entry.effectId)
      }
    }
  }
  return referenced
}

function pruneUnreferencedDamage(effects: unknown[], referenced: ReadonlySet<string>): unknown[] {
  return effects.filter(
    (effect) =>
      !isRecord(effect) ||
      effect.kind !== 'damage' ||
      (typeof effect.id === 'string' && referenced.has(effect.id)),
  )
}

export function normalizeSavingThrowOutcomes(value: unknown): ResolutionOutcome[] {
  if (!Array.isArray(value)) return []
  const rows = value.filter(
    (row): row is ResolutionOutcome => isRecord(row) && typeof row.result === 'string',
  )
  return stripEmptyOutcomeSlots(normalizeOutcomeOrder({ kind: 'saving-throw' }, rows))
}

function normalizeSaveOutcomeDraft<T extends SaveResolution>(resolution: T): T {
  if (!Array.isArray(resolution.outcomes)) return resolution
  const outcomes = normalizeSavingThrowOutcomes(resolution.outcomes)
  if (!Array.isArray(resolution.effects)) return { ...resolution, outcomes }
  const effects = pruneUnreferencedDamage(resolution.effects, referencedEffectIds(outcomes))
  return { ...resolution, outcomes, effects }
}
