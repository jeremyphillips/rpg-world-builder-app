import type { PositiveDistance } from '../../primitives/units'
import { completeAreaGeometry } from '../../primitives/area-geometry'
import type { AreaGeometry } from '../../primitives/area-geometry'
import type { EffectEnd } from '../../primitives/mechanics/effect-end'
import type { OrderedConditionEffect } from '../../primitives/mechanics/ordered-effect'
import type { Ability } from '../../vocab/ability'
import type { DamageTypeId } from '../../vocab/damage/vocabulary'
import type { EffectResolution, ResolutionEffectId } from '../lib/resolution/schema'
import { effectResolutionSchema } from '../lib/resolution/schema'
import type { SaveMethodDcSource } from '../lib/saving-throw/schema'
import { nextResolutionEffectId } from '../lib/resolution/resolution-effect-id-alloc'
import type { RepeatSave } from '../lib/resolution/repeat-save'
import type { ResolutionOutcomeEffect } from '../lib/resolution/resolution-outcome-effect'
import type { ResolutionTargetRequirement } from '../lib/resolution/target-requirements'

// ---------------------------------------------------------------------------
// Public preset ids (Tier A + B + note-backed rider breaths)
// ---------------------------------------------------------------------------

export const BREATH_PRESET_IDS = [
  'fire-breath',
  'lightning-breath',
  'acid-breath',
  'cold-breath',
  'poison-breath',
  'steam-breath',
  'blinding-breath',
  'petrifying-breath',
  'sleep-breath',
  'paralyzing-breath',
  'repulsion-breath',
  'slowing-breath',
  'weakening-breath',
] as const

export type BreathPresetId = (typeof BREATH_PRESET_IDS)[number]

/** @deprecated Prefer `BreathPresetId` and `buildBreathPresetResolution`. */
export const DAMAGE_BREATH_DAMAGE_TYPES = ['fire', 'lightning'] as const

/** @deprecated Prefer `BreathPresetId` and `buildBreathPresetResolution`. */
export type DamageBreathDamageType = (typeof DAMAGE_BREATH_DAMAGE_TYPES)[number]

const DAMAGE_BREATH_PRESET_BY_DAMAGE_TYPE: Record<DamageBreathDamageType, BreathPresetId> = {
  fire: 'fire-breath',
  lightning: 'lightning-breath',
}

const DEFAULT_SELECTION_MODE = 'self' as const

const STANDARD_REPEAT_SAVE_TIMING = {
  participant: 'target',
  boundary: 'end',
  which: 'next',
} as const satisfies RepeatSave['timing']

type DamageRollStarter = { readonly dice: { readonly count: number; readonly faces: number } }

// ---------------------------------------------------------------------------
// Internal area helpers
// ---------------------------------------------------------------------------

function ftDistance(value: number): PositiveDistance {
  return { value, unit: 'ft' }
}

function breathConeArea(lengthFt: number): AreaGeometry {
  const completed = completeAreaGeometry({
    shape: 'cone',
    length: ftDistance(lengthFt),
  })
  if (!completed) {
    throw new Error(`Invalid breath cone area (${lengthFt} ft).`)
  }
  return completed
}

function breathLineArea(lengthFt: number, widthFt: number): AreaGeometry {
  const completed = completeAreaGeometry({
    shape: 'line',
    length: ftDistance(lengthFt),
    width: ftDistance(widthFt),
  })
  if (!completed) {
    throw new Error(`Invalid breath line area (${lengthFt}×${widthFt} ft).`)
  }
  return completed
}

// ---------------------------------------------------------------------------
// Internal resolution composables
// ---------------------------------------------------------------------------

const DEFAULT_BREATH_DC_SOURCE: SaveMethodDcSource = {
  kind: 'ability',
  ability: 'con',
  proficient: true,
}

function breathSavingThrowEnvelope(ability: Ability, dcSource: SaveMethodDcSource) {
  return { kind: 'saving-throw' as const, ability, dcSource }
}

function breathDamageEffect(
  effectId: ResolutionEffectId,
  damageType: DamageTypeId,
  roll: DamageRollStarter,
) {
  return {
    id: effectId,
    kind: 'damage' as const,
    roll,
    damageType,
  }
}

function breathDamageReferenceOutcomes(effectId: ResolutionEffectId) {
  return [
    {
      result: 'failed-save' as const,
      effects: [{ kind: 'effect-reference' as const, effectId, amount: 'full' as const }],
    },
    {
      result: 'successful-save' as const,
      effects: [{ kind: 'effect-reference' as const, effectId, amount: 'half' as const }],
    },
  ]
}

function breathDamageEnvelope(
  effectId: ResolutionEffectId,
  damageType: DamageTypeId,
  roll: DamageRollStarter,
): Pick<EffectResolution, 'effects' | 'outcomes'> {
  return {
    effects: [breathDamageEffect(effectId, damageType, roll)] as EffectResolution['effects'],
    outcomes: breathDamageReferenceOutcomes(effectId),
  }
}

function breathConditionOutcome(
  conditionId: OrderedConditionEffect['conditionId'],
  options?: {
    end?: EffectEnd
    replacesConditionId?: OrderedConditionEffect['conditionId']
  },
): OrderedConditionEffect {
  return {
    kind: 'condition',
    conditionId,
    ...(options?.end ? { end: options.end } : {}),
    ...(options?.replacesConditionId ? { replacesConditionId: options.replacesConditionId } : {}),
  }
}

function breathConditionSaveOutcomes(
  failedSaveEffects: ResolutionOutcomeEffect[],
  options?: {
    repeatSave?: RepeatSave
    failedOrSuccessfulSaveNote?: string
  },
): EffectResolution['outcomes'] {
  const outcomes: EffectResolution['outcomes'] = [
    {
      result: 'failed-save',
      effects: failedSaveEffects,
      ...(options?.repeatSave ? { repeatSave: options.repeatSave } : {}),
    },
    { result: 'successful-save', effects: [] },
  ]
  if (options?.failedOrSuccessfulSaveNote?.trim()) {
    outcomes.push({
      result: 'failed-or-successful-save',
      effects: [{ kind: 'note', description: options.failedOrSuccessfulSaveNote.trim() }],
    })
  }
  return outcomes
}

function breathStandardRepeatSave(secondFailureEffects: ResolutionOutcomeEffect[]): RepeatSave {
  return {
    timing: STANDARD_REPEAT_SAVE_TIMING,
    successOnRepeatEndsEffect: false,
    secondFailure: { effects: secondFailureEffects },
  }
}

function breathTargetEndNextTurn(): EffectEnd {
  return {
    kind: 'turn-bound',
    participant: 'target',
    boundary: 'end',
    which: 'next',
  }
}

function breathSourceEndNextTurn(): EffectEnd {
  return {
    kind: 'turn-bound',
    participant: 'source',
    boundary: 'end',
    which: 'next',
  }
}

function breathTimedMinutes(value: number): EffectEnd {
  return { kind: 'timed', value, unit: 'minute' }
}

const STEAM_UNDERWATER_FIRE_NOTE = "Being underwater doesn't grant Resistance to this Fire damage."

const REPULSION_PUSH_NOTE = 'The target is pushed up to 40 feet straight away from the source.'

const SLOWING_BREATH_FAILURE_NOTE =
  "The target can't take Reactions; its Speed is halved; and it can take either an action or a Bonus Action on its turn, not both. This effect lasts until the end of its next turn."

const WEAKENING_DEBUFF_NOTE =
  'The target has Disadvantage on Strength-based D20 Tests and subtracts 3 (1d6) from its damage rolls.'

const WEAKENING_REPEAT_SAVE_NOTE =
  'The target repeats the saving throw at the end of each of its turns, ending the effect on itself on a success. After 1 minute, it succeeds automatically.'

// ---------------------------------------------------------------------------
// Stable effect ids (fixed seed callbacks)
// ---------------------------------------------------------------------------

const BREATH_DAMAGE_EFFECT_ID_BY_PRESET: Record<
  Extract<
    BreathPresetId,
    | 'fire-breath'
    | 'lightning-breath'
    | 'acid-breath'
    | 'cold-breath'
    | 'poison-breath'
    | 'steam-breath'
  >,
  () => ResolutionEffectId
> = {
  'fire-breath': () => nextResolutionEffectId([], () => '6f1c0a2e-4b7d-4e1a-9c3f-8a2d5e7b1c04'),
  'lightning-breath': () =>
    nextResolutionEffectId([], () => 'c4e8b2a1-9f3d-4e6c-8b1a-2d5f7e9c3b08'),
  'acid-breath': () => nextResolutionEffectId([], () => 'a3d7f1e2-8c4b-4a9f-9e2d-1b6c8f0a4d12'),
  'cold-breath': () => nextResolutionEffectId([], () => 'b2e6c0d1-7a3f-4b8e-8d1c-0a5b7e9c2f03'),
  'poison-breath': () => nextResolutionEffectId([], () => 'd4f8a2b3-6c1e-4d7a-9f0e-2c4d6a8b0e15'),
  'steam-breath': () => nextResolutionEffectId([], () => 'e5a9b3c4-7d2f-4e8b-0a1f-3d5e7b9c1f26'),
}

type BreathPresetDeclarativeRow =
  | {
      readonly kind: 'damage-half'
      readonly id: Extract<
        BreathPresetId,
        | 'fire-breath'
        | 'lightning-breath'
        | 'acid-breath'
        | 'cold-breath'
        | 'poison-breath'
        | 'steam-breath'
      >
      readonly saveAbility: Ability
      readonly area: AreaGeometry
      readonly damageType: DamageTypeId
      readonly roll: DamageRollStarter
      readonly failedOrSuccessfulSaveNote?: string
    }
  | {
      readonly kind: 'condition'
      readonly id: 'blinding-breath' | 'petrifying-breath' | 'sleep-breath' | 'paralyzing-breath'
      readonly saveAbility: Ability
      readonly area: AreaGeometry
      readonly buildOutcomes: () => EffectResolution['outcomes']
    }
  | {
      readonly kind: 'rider'
      readonly id: 'repulsion-breath' | 'slowing-breath' | 'weakening-breath'
      readonly saveAbility: Ability
      readonly area: AreaGeometry
      readonly occupantRequirements?: readonly ResolutionTargetRequirement[]
      readonly buildOutcomes: () => EffectResolution['outcomes']
    }

const BREATH_PRESET_CONFIG: Record<BreathPresetId, BreathPresetDeclarativeRow> = {
  'fire-breath': {
    kind: 'damage-half',
    id: 'fire-breath',
    saveAbility: 'dex',
    area: breathConeArea(15),
    damageType: 'fire',
    roll: { dice: { count: 1, faces: 6 } },
  },
  'lightning-breath': {
    kind: 'damage-half',
    id: 'lightning-breath',
    saveAbility: 'dex',
    area: breathLineArea(60, 5),
    damageType: 'lightning',
    roll: { dice: { count: 1, faces: 10 } },
  },
  'acid-breath': {
    kind: 'damage-half',
    id: 'acid-breath',
    saveAbility: 'dex',
    area: breathLineArea(60, 5),
    damageType: 'acid',
    roll: { dice: { count: 1, faces: 8 } },
  },
  'cold-breath': {
    kind: 'damage-half',
    id: 'cold-breath',
    saveAbility: 'con',
    area: breathConeArea(15),
    damageType: 'cold',
    roll: { dice: { count: 1, faces: 8 } },
  },
  'poison-breath': {
    kind: 'damage-half',
    id: 'poison-breath',
    saveAbility: 'con',
    area: breathConeArea(15),
    damageType: 'poison',
    roll: { dice: { count: 1, faces: 6 } },
  },
  'steam-breath': {
    kind: 'damage-half',
    id: 'steam-breath',
    saveAbility: 'con',
    area: breathConeArea(15),
    damageType: 'fire',
    roll: { dice: { count: 1, faces: 6 } },
    failedOrSuccessfulSaveNote: STEAM_UNDERWATER_FIRE_NOTE,
  },
  'blinding-breath': {
    kind: 'condition',
    id: 'blinding-breath',
    saveAbility: 'dex',
    area: breathConeArea(15),
    buildOutcomes: () =>
      breathConditionSaveOutcomes([
        breathConditionOutcome('blinded', { end: breathSourceEndNextTurn() }),
      ]),
  },
  'petrifying-breath': {
    kind: 'condition',
    id: 'petrifying-breath',
    saveAbility: 'con',
    area: breathConeArea(30),
    buildOutcomes: () =>
      breathConditionSaveOutcomes([breathConditionOutcome('restrained')], {
        repeatSave: breathStandardRepeatSave([
          breathConditionOutcome('petrified', { replacesConditionId: 'restrained' }),
        ]),
      }),
  },
  'sleep-breath': {
    kind: 'condition',
    id: 'sleep-breath',
    saveAbility: 'con',
    area: breathConeArea(15),
    buildOutcomes: () =>
      breathConditionSaveOutcomes(
        [breathConditionOutcome('incapacitated', { end: breathTargetEndNextTurn() })],
        {
          repeatSave: breathStandardRepeatSave([
            breathConditionOutcome('unconscious', { end: breathTimedMinutes(10) }),
          ]),
        },
      ),
  },
  'paralyzing-breath': {
    kind: 'condition',
    id: 'paralyzing-breath',
    saveAbility: 'con',
    area: breathConeArea(15),
    buildOutcomes: () =>
      breathConditionSaveOutcomes([breathConditionOutcome('incapacitated')], {
        repeatSave: {
          timing: STANDARD_REPEAT_SAVE_TIMING,
          successOnRepeatEndsEffect: false,
          secondFailure: {
            effects: [breathConditionOutcome('paralyzed')],
            note: 'The target can repeat the saving throw at the end of each of its turns, automatically succeeding after 1 minute',
          },
        },
      }),
  },
  'repulsion-breath': {
    kind: 'rider',
    id: 'repulsion-breath',
    saveAbility: 'str',
    area: breathConeArea(30),
    buildOutcomes: () =>
      breathConditionSaveOutcomes([
        breathConditionOutcome('prone'),
        { kind: 'note', description: REPULSION_PUSH_NOTE },
      ]),
  },
  'slowing-breath': {
    kind: 'rider',
    id: 'slowing-breath',
    saveAbility: 'con',
    area: breathConeArea(30),
    buildOutcomes: () =>
      breathConditionSaveOutcomes([{ kind: 'note', description: SLOWING_BREATH_FAILURE_NOTE }]),
  },
  'weakening-breath': {
    kind: 'rider',
    id: 'weakening-breath',
    saveAbility: 'str',
    area: breathConeArea(30),
    occupantRequirements: [
      { kind: 'written', text: "that isn't currently affected by this breath" },
    ],
    buildOutcomes: () =>
      breathConditionSaveOutcomes([{ kind: 'note', description: WEAKENING_DEBUFF_NOTE }], {
        repeatSave: {
          timing: STANDARD_REPEAT_SAVE_TIMING,
          successOnRepeatEndsEffect: false,
          secondFailure: { note: WEAKENING_REPEAT_SAVE_NOTE },
        },
      }),
  },
}

function resolveBreathPresetEffectId(presetId: BreathPresetId): ResolutionEffectId | undefined {
  const alloc =
    BREATH_DAMAGE_EFFECT_ID_BY_PRESET[presetId as keyof typeof BREATH_DAMAGE_EFFECT_ID_BY_PRESET]
  return alloc?.()
}

function buildDeclarativeBreathResolution(
  row: BreathPresetDeclarativeRow,
  options?: { effectIdOverride?: ResolutionEffectId; dcSource?: SaveMethodDcSource },
): EffectResolution {
  const dcSource = options?.dcSource ?? DEFAULT_BREATH_DC_SOURCE
  const base = {
    selectionMode: DEFAULT_SELECTION_MODE,
    areaOfEffect: row.area,
    method: breathSavingThrowEnvelope(row.saveAbility, dcSource),
  }

  if (row.kind === 'damage-half') {
    const effectId = options?.effectIdOverride ?? resolveBreathPresetEffectId(row.id)!
    const envelope = breathDamageEnvelope(effectId, row.damageType, row.roll)
    const outcomes = row.failedOrSuccessfulSaveNote
      ? [
          ...envelope.outcomes,
          {
            result: 'failed-or-successful-save' as const,
            effects: [
              {
                kind: 'note' as const,
                description: row.failedOrSuccessfulSaveNote,
              },
            ],
          },
        ]
      : envelope.outcomes
    return effectResolutionSchema.parse({
      ...base,
      effects: envelope.effects,
      outcomes,
    })
  }

  const occupantRequirements = row.kind === 'rider' ? row.occupantRequirements : undefined

  return effectResolutionSchema.parse({
    ...base,
    ...(occupantRequirements?.length ? { occupantRequirements } : {}),
    effects: [],
    outcomes: row.buildOutcomes(),
  })
}

/** Build a publish-valid breath weapon resolution from declarative preset config. */
export function buildBreathPresetResolution(
  presetId: BreathPresetId,
  options?: { effectId?: ResolutionEffectId; dcSource?: SaveMethodDcSource },
): EffectResolution {
  const row = BREATH_PRESET_CONFIG[presetId]
  if (!row) {
    throw new Error(`Unknown breath preset id: ${presetId}`)
  }
  return buildDeclarativeBreathResolution(row, {
    effectIdOverride: options?.effectId,
    dcSource: options?.dcSource,
  })
}

/** Stable opaque ids for damage breath definitions (table tests). */
export function getBreathPresetDamageEffectId(
  presetId: BreathPresetId,
): ResolutionEffectId | undefined {
  return resolveBreathPresetEffectId(presetId)
}

/** Convenience wrapper for damage-type breath preset resolution. */
export function buildDamageBreathResolution(
  damageType: DamageBreathDamageType,
  effectId?: ResolutionEffectId,
): EffectResolution {
  return buildBreathPresetResolution(DAMAGE_BREATH_PRESET_BY_DAMAGE_TYPE[damageType], { effectId })
}

const GENERIC_FIXED_AREA_SAVE_EFFECT_ID = nextResolutionEffectId(
  [],
  () => '8a7e2f9c-5d4b-4a1e-9c3f-2b6d8e1f4a07',
)

/** Draft shell for generic fixed-area save families (e.g. breath weapon) — `self` without a creature target. */
export function buildGenericFixedAreaSaveDraftShell() {
  const areaOfEffect = completeAreaGeometry({
    shape: 'cone',
    length: ftDistance(15),
  })
  if (!areaOfEffect) {
    throw new Error('Generic fixed-area save draft requires a valid starter area.')
  }
  const effectId = GENERIC_FIXED_AREA_SAVE_EFFECT_ID
  const damageType: DamageTypeId = 'fire'
  return {
    selectionMode: DEFAULT_SELECTION_MODE,
    areaOfEffect,
    method: { kind: 'saving-throw' as const, ability: 'con' as const },
    effects: [
      {
        id: effectId,
        kind: 'damage' as const,
        roll: { dice: { count: 1, faces: 6 as const } },
        damageType,
      },
    ],
    outcomes: [
      {
        result: 'failed-save' as const,
        effects: [{ kind: 'effect-reference' as const, effectId, amount: 'full' as const }],
      },
      {
        result: 'successful-save' as const,
        effects: [{ kind: 'effect-reference' as const, effectId, amount: 'half' as const }],
      },
    ],
  }
}
