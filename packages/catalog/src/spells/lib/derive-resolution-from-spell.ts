import {
  buildDefaultOutcomeSlots,
  defaultOriginFromSpellRange,
  inferPointSelectionModeFromSpell,
  inferResolutionTargetCountKind,
  spellResolutionSchema,
  spellSchema,
  RESOLUTION_PRIMARY_DAMAGE_EFFECT_ID,
  RESOLUTION_PRIMARY_HEALING_EFFECT_ID,
  RESOLUTION_PRIMARY_TEMPORARY_HIT_POINTS_EFFECT_ID,
  stripEmptyOutcomeSlots,
  type Ability,
  type AreaGeometry,
  type Spell,
  type SpellAtomicEffect,
  type SpellDamageEffect,
  type SpellHealingEffect,
  type SpellResolution,
  type ResolutionEffect,
  type ResolutionEffectId,
  SPELL_RESOLUTION_CASTER_SAVE_DC_SOURCE,
  type SpellResolutionMethod,
  type ResolutionOrigin,
  type ResolutionSelectionMode,
  type ResolutionTarget,
  type ResolutionTargetCountKind,
  type ResolutionTargetProximity,
  type SpellTemporaryHitPointsEffect,
} from '@rpg/contracts'

import { SRD_521_SPELL_RESOLUTION_DERIVATION_EFFECTS } from './spell-resolution-derivation-effects'

export type ResolutionDerivationOverrides = {
  method?: SpellResolutionMethod
  saveAbility?: Ability
  selectionMode?: ResolutionSelectionMode
  proximity?: ResolutionTargetProximity
  target?: {
    count?: number
    countKind?: ResolutionTargetCountKind
    kind?: ResolutionTarget['kind']
    proximity?: ResolutionTargetProximity
  }
  origin?: ResolutionOrigin
  areaOfEffect?: AreaGeometry
  outcomes?: SpellResolution['outcomes']
  /** Applies to the hit outcome branch when method is attack. */
  hitNote?: string
  /** Applies to the failed-save outcome branch when method is saving-throw. */
  failedSaveNote?: string
}

const DEFAULT_TARGET_KIND = 'creature-or-object' as const

const PRIMARY_RESOLUTION_EFFECT_KINDS = [
  'damage',
  'healing',
  'temporary-hit-points',
] as const satisfies readonly SpellAtomicEffect['kind'][]

type PrimaryResolutionEffectKind = (typeof PRIMARY_RESOLUTION_EFFECT_KINDS)[number]

type PrimaryResolutionEffect = Extract<SpellAtomicEffect, { kind: PrimaryResolutionEffectKind }>

/** First unlabeled roll-bearing effect — excludes hex-style extra-damage riders. */
export function findPrimaryDamageEffect(
  effects: readonly SpellAtomicEffect[] | null | undefined,
): SpellDamageEffect | undefined {
  const primary = findPrimaryResolutionEffect(effects)
  return primary?.kind === 'damage' ? primary : undefined
}

export function findPrimaryResolutionEffect(
  effects: readonly SpellAtomicEffect[] | null | undefined,
): PrimaryResolutionEffect | undefined {
  if (!effects?.length) return undefined

  return effects.find(
    (effect): effect is PrimaryResolutionEffect =>
      PRIMARY_RESOLUTION_EFFECT_KINDS.includes(effect.kind as PrimaryResolutionEffectKind) &&
      !('label' in effect && effect.label),
  )
}

function primaryEffectIdForKind(kind: PrimaryResolutionEffectKind): ResolutionEffectId {
  switch (kind) {
    case 'damage':
      return RESOLUTION_PRIMARY_DAMAGE_EFFECT_ID
    case 'healing':
      return RESOLUTION_PRIMARY_HEALING_EFFECT_ID
    case 'temporary-hit-points':
      return RESOLUTION_PRIMARY_TEMPORARY_HIT_POINTS_EFFECT_ID
    default: {
      const _exhaustive: never = kind
      return _exhaustive
    }
  }
}

function buildResolutionEffect(primary: PrimaryResolutionEffect): ResolutionEffect {
  const id = primaryEffectIdForKind(primary.kind)

  switch (primary.kind) {
    case 'damage':
      return {
        id,
        kind: 'damage',
        roll: primary.roll,
        damageType: primary.damageType,
      }
    case 'healing':
      return {
        id,
        kind: 'healing',
        roll: (primary as SpellHealingEffect).roll,
      }
    case 'temporary-hit-points':
      return {
        id,
        kind: 'temporary-hit-points',
        roll: (primary as SpellTemporaryHitPointsEffect).roll,
      }
    default: {
      const _exhaustive: never = primary
      return _exhaustive
    }
  }
}

function mapDeliveryMethodToResolutionMethod(
  deliveryMethod: Spell['deliveryMethod'],
): SpellResolutionMethod | undefined {
  if (deliveryMethod === 'ranged-spell-attack') {
    return { kind: 'attack', attackType: 'ranged-spell' }
  }
  if (deliveryMethod === 'melee-spell-attack') {
    return { kind: 'attack', attackType: 'melee-spell' }
  }
  return undefined
}

function mapSpellRangeToTargetProximity(
  spellRange: Spell['range'],
  method: SpellResolutionMethod | undefined,
): ResolutionTargetProximity | undefined {
  switch (spellRange.kind) {
    case 'self':
      return undefined
    case 'touch':
      if (method?.kind === 'attack' && method.attackType === 'melee-spell') {
        return { kind: 'reach' }
      }
      return { kind: 'touch' }
    case 'distance':
      return {
        kind: 'distance',
        distance: { value: spellRange.value.value, unit: 'ft' },
      }
    default:
      return undefined
  }
}

function spellSavingThrowMethod(ability: Ability): SpellResolutionMethod {
  return {
    kind: 'saving-throw',
    ability,
    dcSource: SPELL_RESOLUTION_CASTER_SAVE_DC_SOURCE,
  }
}

function withSpellSaveDcSource(method: SpellResolutionMethod): SpellResolutionMethod {
  if (method.kind !== 'saving-throw') return method
  if (method.dcSource) return method
  return { ...method, dcSource: SPELL_RESOLUTION_CASTER_SAVE_DC_SOURCE }
}

function defaultMethodForPrimaryEffect(
  primary: PrimaryResolutionEffect,
  spell: Pick<Spell, 'deliveryMethod'>,
  overrides: ResolutionDerivationOverrides,
): SpellResolutionMethod | undefined {
  if (overrides.method) return withSpellSaveDcSource(overrides.method)
  if (overrides.saveAbility) {
    return spellSavingThrowMethod(overrides.saveAbility)
  }

  if (primary.kind === 'healing' || primary.kind === 'temporary-hit-points') {
    return { kind: 'automatic' }
  }

  return mapDeliveryMethodToResolutionMethod(spell.deliveryMethod)
}

function buildMethod(
  spell: Pick<Spell, 'deliveryMethod'>,
  overrides: ResolutionDerivationOverrides,
  primary: PrimaryResolutionEffect,
): SpellResolutionMethod | undefined {
  return defaultMethodForPrimaryEffect(primary, spell, overrides)
}

function resolveAreaOfEffect(
  spell: Pick<Spell, 'areaOfEffect'>,
  overrides: ResolutionDerivationOverrides,
): AreaGeometry | undefined {
  return overrides.areaOfEffect ?? spell.areaOfEffect
}

function buildSelfSelection(
  spell: Pick<Spell, 'areaOfEffect'>,
  overrides: ResolutionDerivationOverrides,
): Pick<SpellResolution, 'selectionMode' | 'areaOfEffect'> {
  const areaOfEffect = resolveAreaOfEffect(spell, overrides)
  return {
    selectionMode: 'self',
    ...(areaOfEffect ? { areaOfEffect } : {}),
  }
}

function buildPointSelection(
  spell: Pick<Spell, 'range' | 'areaOfEffect'>,
  overrides: ResolutionDerivationOverrides,
): Pick<SpellResolution, 'selectionMode' | 'origin' | 'areaOfEffect'> {
  const origin = overrides.origin ?? defaultOriginFromSpellRange(spell)
  const areaOfEffect = resolveAreaOfEffect(spell, overrides)

  return {
    selectionMode: 'point',
    ...(origin ? { origin } : {}),
    ...(areaOfEffect ? { areaOfEffect } : {}),
  }
}

function buildTargetsSelection(
  _spell: Pick<Spell, 'range'>,
  _method: SpellResolutionMethod,
  overrides: ResolutionDerivationOverrides,
  proximity: ResolutionTargetProximity,
): Pick<SpellResolution, 'selectionMode' | 'target'> {
  const count = overrides.target?.count ?? 1
  const target: ResolutionTarget = {
    count,
    countKind: inferResolutionTargetCountKind(count, overrides.target?.countKind),
    kind: overrides.target?.kind ?? DEFAULT_TARGET_KIND,
    proximity,
  }

  return { selectionMode: 'targets', target }
}

function inferSelectionMode(
  spell: Pick<Spell, 'range' | 'areaOfEffect'>,
  method: SpellResolutionMethod,
  overrides: ResolutionDerivationOverrides,
): ResolutionSelectionMode {
  if (overrides.selectionMode) return overrides.selectionMode

  const hasProximityOverride = Boolean(overrides.proximity ?? overrides.target?.proximity)
  if (!hasProximityOverride && spell.range.kind === 'self') return 'self'

  const pointMode = inferPointSelectionModeFromSpell({ ...spell, method })
  if (pointMode === 'point') return 'point'

  return 'targets'
}

function buildSelectionEnvelope(
  spell: Pick<Spell, 'range' | 'areaOfEffect'>,
  method: SpellResolutionMethod,
  overrides: ResolutionDerivationOverrides,
): Pick<SpellResolution, 'selectionMode' | 'target' | 'origin' | 'areaOfEffect'> {
  const proximityOverride = overrides.proximity ?? overrides.target?.proximity
  const proximity: ResolutionTargetProximity =
    proximityOverride ??
    mapSpellRangeToTargetProximity(spell.range, method) ??
    ({ kind: 'touch' } as const)

  const mode = inferSelectionMode(spell, method, overrides)

  switch (mode) {
    case 'self':
      return buildSelfSelection(spell, overrides)
    case 'point':
      return buildPointSelection(spell, overrides)
    case 'targets':
      return buildTargetsSelection(spell, method, overrides, proximity)
    case 'none':
      return { selectionMode: 'none' }
    default: {
      const _exhaustive: never = mode
      return _exhaustive
    }
  }
}

function buildOutcomes(
  method: SpellResolutionMethod,
  effectId: ResolutionEffectId,
  overrides: ResolutionDerivationOverrides,
): SpellResolution['outcomes'] {
  if (overrides.outcomes) return overrides.outcomes

  const defaults = buildDefaultOutcomeSlots(method, effectId)
  const hitNote = overrides.hitNote?.trim()
  const failedSaveNote = overrides.failedSaveNote?.trim()

  if (method.kind === 'attack' && hitNote) {
    return stripEmptyOutcomeSlots(
      defaults.map((outcome) =>
        outcome.result === 'hit'
          ? {
              ...outcome,
              effects: [
                ...(outcome.effects ?? []),
                { kind: 'note' as const, description: hitNote },
              ],
            }
          : outcome,
      ),
    )
  }

  if (method.kind === 'saving-throw' && failedSaveNote) {
    return stripEmptyOutcomeSlots(
      defaults.map((outcome) =>
        outcome.result === 'failed-save'
          ? {
              ...outcome,
              effects: [
                ...(outcome.effects ?? []),
                { kind: 'note' as const, description: failedSaveNote },
              ],
            }
          : outcome,
      ),
    )
  }

  return stripEmptyOutcomeSlots(defaults)
}

/** Derives a contract resolution envelope from spell metadata and derivation effect snapshots. */
export function deriveResolutionFromSpell(
  spell: Pick<Spell, 'slug' | 'deliveryMethod' | 'range' | 'areaOfEffect'>,
  overrides: ResolutionDerivationOverrides = {},
): SpellResolution {
  const atomicEffects =
    SRD_521_SPELL_RESOLUTION_DERIVATION_EFFECTS[
      spell.slug as keyof typeof SRD_521_SPELL_RESOLUTION_DERIVATION_EFFECTS
    ]
  const primaryEffect = findPrimaryResolutionEffect(atomicEffects)
  if (!primaryEffect) {
    throw new Error('Spell has no primary resolution effect for derivation.')
  }

  const resolutionEffect = buildResolutionEffect(primaryEffect)
  const rawMethod = buildMethod(spell, overrides, primaryEffect)
  if (!rawMethod) {
    throw new Error('Could not derive resolution method from spell metadata.')
  }
  const method = withSpellSaveDcSource(rawMethod)

  const candidate = {
    ...buildSelectionEnvelope(spell, method, overrides),
    method,
    effects: [resolutionEffect],
    outcomes: buildOutcomes(method, resolutionEffect.id, overrides),
  }

  return spellResolutionSchema.parse(candidate)
}

/** Derives resolution and validates the full spell read model. */
export function deriveAndValidateSpellResolution(
  spell: Spell,
  overrides: ResolutionDerivationOverrides = {},
): SpellResolution {
  const resolution = deriveResolutionFromSpell(spell, overrides)
  spellSchema.parse({ ...spell, resolution })
  return resolution
}
