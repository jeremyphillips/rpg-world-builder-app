import { z } from 'zod'

import { addCustomRefinementIssue } from '../../../../../lib/add-custom-refinement-issue'
import { overlayOrderedList, overlayRestoreIdRows } from '../../system-overlay/overlay-presets'
import { areaGeometryDraftSchema, areaGeometrySchema } from '../../../../primitives/area-geometry'
import { refineSaveDamageLinkage } from '../envelope-save/save-damage-linkage'
import { rollSchema } from '../../../../primitives/mechanics/roll'
import { damageTypeIdSchema } from '../../../../vocab/damage/vocabulary'
import {
  RESOLUTION_OUTCOME_RESULTS,
  RESOLUTION_SELECTION_MODES,
  RESOLUTION_TARGET_COUNT_KINDS,
  RESOLUTION_TARGET_KINDS,
  inferResolutionTargetCountKind,
  type ResolutionMethodKind,
  type ResolutionOutcomeResult,
  type ResolutionSelectionMode,
} from '../../../../vocab/resolution'
import { isEffectKindAllowedForTarget } from '../requirements/effect-target-compatibility'
import type { OrderedConditionEffect } from '../../../../primitives/mechanics/ordered-effect'
import {
  resolutionOutcomeEffectSchema,
  type ResolutionOutcomeEffect,
} from './resolution-outcome-effect'

export {
  resolutionEffectReferenceSchema,
  resolutionOutcomeEffectSchema,
  type ResolutionEffectReference,
  type ResolutionOutcomeEffect,
} from './resolution-outcome-effect'
import { resolutionEffectIdSchema, type ResolutionEffectId } from './resolution-effect-id'
import {
  getAllowedOutcomeResultsForMethod,
  hasMeaningfulOutcomeContent,
  supportsPartialApplicationForEffectKind,
} from '../outcomes/outcome-slots'
import {
  hasMeaningfulRepeatSaveSecondFailure,
  repeatSaveSchema,
  type RepeatSave,
} from '../outcomes/repeat-save'
import { validateResolutionMethodCompatibility } from '../selection/selection-method-compatibility'
import { validateResolutionModeFields } from '../selection/selection-mode-validation'
import { isResolutionEffectKind } from '../selection/selection-availability'
import {
  refineRequirementsForTargetKind,
  resolutionTargetRequirementsSchema,
} from '../requirements/target-requirements'
import { resolutionValidationMessages } from '../validation-messages'
import {
  resolutionSavingThrowMethodDraftSchema,
  resolutionSavingThrowMethodSchema,
} from '../envelope-save/save-method-schemas'

export {
  lockSavingThrowMethodAbility,
  resolutionSavingThrowMethodDraftSchema,
  resolutionSavingThrowMethodSchema,
} from '../envelope-save/save-method-schemas'

const resolutionDistanceSchema = z.object({
  value: z.number().int().positive(),
  unit: z.literal('ft').default('ft'),
})

export const resolutionAutomaticMethodSchema = z
  .object({
    kind: z.literal('automatic'),
  })
  .strict()

export const resolutionAutomaticMethodDraftSchema = resolutionAutomaticMethodSchema

export const effectResolutionMethodSchema = z.discriminatedUnion('kind', [
  resolutionSavingThrowMethodSchema,
  resolutionAutomaticMethodSchema,
])

export const effectResolutionMethodDraftSchema = z.discriminatedUnion('kind', [
  resolutionSavingThrowMethodDraftSchema,
  resolutionAutomaticMethodDraftSchema,
])

export type EffectResolutionMethod = z.infer<typeof effectResolutionMethodSchema>
export type EffectResolutionMethodDraft = z.infer<typeof effectResolutionMethodDraftSchema>

export { resolutionEffectIdSchema, type ResolutionEffectId } from './resolution-effect-id'

export const resolutionTargetProximitySchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('touch') }),
  z.object({
    kind: z.literal('reach'),
    distance: resolutionDistanceSchema.optional(),
  }),
  z.object({
    kind: z.literal('distance'),
    distance: resolutionDistanceSchema,
  }),
])

export type ResolutionTargetProximity = z.infer<typeof resolutionTargetProximitySchema>

export const resolutionDamageEffectSchema = z.object({
  id: resolutionEffectIdSchema,
  kind: z.literal('damage'),
  roll: rollSchema,
  damageType: damageTypeIdSchema,
})

export type ResolutionDamageEffect = z.infer<typeof resolutionDamageEffectSchema>

export const resolutionHealingEffectSchema = z.object({
  id: resolutionEffectIdSchema,
  kind: z.literal('healing'),
  roll: rollSchema,
})

export type ResolutionHealingEffect = z.infer<typeof resolutionHealingEffectSchema>

export const resolutionTemporaryHitPointsEffectSchema = z.object({
  id: resolutionEffectIdSchema,
  kind: z.literal('temporary-hit-points'),
  roll: rollSchema,
})

export type ResolutionTemporaryHitPointsEffect = z.infer<
  typeof resolutionTemporaryHitPointsEffectSchema
>

export const resolutionEffectSchema = z.discriminatedUnion('kind', [
  resolutionDamageEffectSchema,
  resolutionHealingEffectSchema,
  resolutionTemporaryHitPointsEffectSchema,
])

export type ResolutionEffect = z.infer<typeof resolutionEffectSchema>

/** In-progress effect library rows may omit roll and damage type until authoring completes. */
export const resolutionDamageEffectDraftSchema = z
  .object({
    id: resolutionEffectIdSchema,
    kind: z.literal('damage'),
    roll: z.unknown().optional(),
    damageType: damageTypeIdSchema.optional(),
  })
  .strip()

export const resolutionHealingEffectDraftSchema = z
  .object({
    id: resolutionEffectIdSchema,
    kind: z.literal('healing'),
    roll: z.unknown().optional(),
  })
  .strip()

export const resolutionTemporaryHitPointsEffectDraftSchema = z
  .object({
    id: resolutionEffectIdSchema,
    kind: z.literal('temporary-hit-points'),
    roll: z.unknown().optional(),
  })
  .strip()

export const resolutionEffectDraftSchema = z.discriminatedUnion('kind', [
  resolutionDamageEffectDraftSchema,
  resolutionHealingEffectDraftSchema,
  resolutionTemporaryHitPointsEffectDraftSchema,
])

export type ResolutionEffectDraft = z.infer<typeof resolutionEffectDraftSchema>

export const resolutionOutcomeSchema = z.object({
  result: z.enum(RESOLUTION_OUTCOME_RESULTS),
  effects: overlayOrderedList(resolutionOutcomeEffectSchema).default([]),
  repeatSave: repeatSaveSchema.optional(),
})

export type ResolutionOutcome = z.infer<typeof resolutionOutcomeSchema>

export const resolutionTargetSchema = z
  .object({
    count: z.number().int().min(1),
    countKind: z.enum(RESOLUTION_TARGET_COUNT_KINDS).optional(),
    kind: z.enum(RESOLUTION_TARGET_KINDS),
    proximity: resolutionTargetProximitySchema,
    requirements: resolutionTargetRequirementsSchema.optional(),
  })
  .superRefine((value, ctx) => {
    value.countKind = inferResolutionTargetCountKind(value.count, value.countKind)
    refineRequirementsForTargetKind(value.kind, value.requirements, ctx)
  })

export type ResolutionTarget = z.infer<typeof resolutionTargetSchema>

/** Authoring default for creature targets at a distance — one creature within 5 feet. */
export const DEFAULT_RESOLUTION_TARGET = {
  count: 1,
  countKind: 'exact',
  kind: 'creature',
  proximity: { kind: 'distance', distance: { value: 5, unit: 'ft' } },
} as const satisfies ResolutionTarget

export const resolutionOriginSchema = z.object({
  proximity: z.object({
    kind: z.literal('distance'),
    distance: resolutionDistanceSchema,
  }),
})

export type ResolutionOrigin = z.infer<typeof resolutionOriginSchema>

export const resolutionSelectionModeSchema = z.enum(RESOLUTION_SELECTION_MODES)

const resolutionEffectsPublishField = overlayRestoreIdRows(resolutionEffectSchema)
const resolutionEffectsDraftField = overlayRestoreIdRows(resolutionEffectDraftSchema).default([])
const resolutionOutcomesPublishField = overlayOrderedList(resolutionOutcomeSchema).min(1)
const resolutionOutcomesDraftField = overlayOrderedList(resolutionOutcomeSchema).default([])

export type ResolutionEnvelopePublishMethodSchema = z.ZodTypeAny

export function resolutionEnvelopePublishFields<M extends z.ZodTypeAny>(method: M) {
  return {
    selectionMode: resolutionSelectionModeSchema,
    target: resolutionTargetSchema.optional(),
    origin: resolutionOriginSchema.optional(),
    areaOfEffect: areaGeometrySchema.optional(),
    occupantRequirements: resolutionTargetRequirementsSchema.optional(),
    effects: resolutionEffectsPublishField,
    outcomes: resolutionOutcomesPublishField,
    method,
  } as const
}

export function resolutionEnvelopeDraftFields() {
  return {
    selectionMode: resolutionSelectionModeSchema.optional(),
    target: resolutionTargetSchema.optional(),
    origin: resolutionOriginSchema.optional(),
    areaOfEffect: areaGeometryDraftSchema.optional(),
    occupantRequirements: resolutionTargetRequirementsSchema.optional(),
    effects: resolutionEffectsDraftField,
    outcomes: resolutionOutcomesDraftField,
    method: resolutionSavingThrowMethodDraftSchema.optional(),
  } as const
}

export function attachEnvelopePublishRefines<T extends z.ZodObject<z.ZodRawShape>>(
  schema: T,
  options: { requireKnownEffectIds?: boolean } = {},
): T {
  return schema.superRefine((value, ctx) => {
    const resolution = value as EffectResolutionValidationInput
    validateEffectResolution(resolution, ctx, {
      requireKnownEffectIds: options.requireKnownEffectIds,
    })
    if (resolution.method.kind === 'saving-throw') {
      refineRepeatSaveSecondFailureForPublish(resolution, ctx)
      refineSaveDamageLinkage(resolution, ctx)
    }
  }) as T
}

const savingThrowResolutionDraftObjectSchema = z.object(resolutionEnvelopeDraftFields()).strict()

export function buildResolutionPublishEnvelope<M extends z.ZodTypeAny>(method: M) {
  return attachEnvelopePublishRefines(
    z.object(resolutionEnvelopePublishFields(method)).strict(),
    {},
  )
}

const SAVING_THROW_DRAFT_FORBIDDEN_OUTCOME_RESULTS = new Set([
  'hit',
  'miss',
  'critical-hit',
  'applied',
])

function buildResolutionDraftEnvelope() {
  return savingThrowResolutionDraftObjectSchema.superRefine((value, ctx) => {
    value.outcomes.forEach((outcome, outcomeIndex) => {
      if (!SAVING_THROW_DRAFT_FORBIDDEN_OUTCOME_RESULTS.has(outcome.result)) return
      addCustomRefinementIssue(
        ctx,
        resolutionValidationMessages.outcomeResultNotAllowedForMethod({
          result: outcome.result,
        }),
        ['outcomes', outcomeIndex, 'result'],
      )
    })
  })
}

export type EffectResolutionValidationInput = {
  selectionMode: ResolutionSelectionMode
  target?: ResolutionTarget
  origin?: ResolutionOrigin
  areaOfEffect?: z.infer<typeof areaGeometrySchema>
  occupantRequirements?: z.infer<typeof resolutionTargetRequirementsSchema>
  method: { kind: ResolutionMethodKind }
  effects: readonly ResolutionEffect[]
  outcomes: readonly {
    result: ResolutionOutcomeResult
    effects?: readonly ResolutionOutcomeEffect[]
    repeatSave?: RepeatSave
  }[]
}

function refineOccupantRequirementsFields(
  resolution: EffectResolutionValidationInput,
  ctx: z.RefinementCtx,
): void {
  const requirements = resolution.occupantRequirements
  if (!requirements) return

  const hasArea = Boolean(resolution.areaOfEffect)
  const areaAllowed = resolution.selectionMode === 'self' || resolution.selectionMode === 'point'
  if (!hasArea || !areaAllowed) {
    addCustomRefinementIssue(ctx, resolutionValidationMessages.occupantRequirementsRequireArea(), [
      'occupantRequirements',
    ])
    return
  }

  refineRequirementsForTargetKind('creature', requirements, ctx, ['occupantRequirements'])
}

type EffectResolutionValidationOptions = {
  /** Publish rejects dangling effect ids. Draft normalize leaves them in place. */
  requireKnownEffectIds?: boolean
}

function outcomeEffectLists(outcome: EffectResolutionValidationInput['outcomes'][number]): Array<{
  effects: readonly ResolutionOutcomeEffect[]
  path: (string | number)[]
}> {
  return [
    { effects: outcome.effects ?? [], path: ['effects'] },
    {
      effects: outcome.repeatSave?.secondFailure.effects ?? [],
      path: ['repeatSave', 'secondFailure', 'effects'],
    },
  ]
}

function validateOutcomeEffectList(
  outcomeIndex: number,
  effects: readonly ResolutionOutcomeEffect[],
  path: (string | number)[],
  effectById: Map<ResolutionEffectId, ResolutionEffect>,
  ctx: z.RefinementCtx,
  options: EffectResolutionValidationOptions,
): void {
  const seenReferenceIds = new Set<string>()
  effects.forEach((effect, effectIndex) => {
    if (effect.kind !== 'effect-reference') return
    if (seenReferenceIds.has(effect.effectId)) {
      addCustomRefinementIssue(
        ctx,
        resolutionValidationMessages.duplicateOutcomeApplicationEffectId(),
        ['outcomes', outcomeIndex, ...path],
      )
    }
    seenReferenceIds.add(effect.effectId)

    const definition = effectById.get(effect.effectId)
    if (!definition) {
      if (options.requireKnownEffectIds === false) return
      addCustomRefinementIssue(
        ctx,
        resolutionValidationMessages.unknownEffectReference({
          effectId: effect.effectId,
        }),
        ['outcomes', outcomeIndex, ...path, effectIndex, 'effectId'],
      )
      return
    }

    if (effect.amount === 'half' && !supportsPartialApplicationForEffectKind(definition.kind)) {
      addCustomRefinementIssue(
        ctx,
        resolutionValidationMessages.halfNotSupportedForEffectKind({
          kind: definition.kind,
        }),
        ['outcomes', outcomeIndex, ...path, effectIndex, 'amount'],
      )
    }
  })
}

export function validateEffectResolution(
  resolution: EffectResolutionValidationInput,
  ctx: z.RefinementCtx,
  options: EffectResolutionValidationOptions = {},
): void {
  validateResolutionModeFields(resolution, ctx)
  refineOccupantRequirementsFields(resolution, ctx)
  validateResolutionMethodCompatibility(
    {
      selectionMode: resolution.selectionMode,
      hasAreaOfEffect: Boolean(resolution.areaOfEffect),
      method: resolution.method,
    },
    ctx,
  )

  const effectById = new Map(resolution.effects.map((effect) => [effect.id, effect]))
  const effectIds = resolution.effects.map((effect) => effect.id)
  const uniqueEffectIds = new Set(effectIds)
  if (uniqueEffectIds.size !== effectIds.length) {
    addCustomRefinementIssue(ctx, resolutionValidationMessages.duplicateEffectId(), ['effects'])
  }

  const targetCompatibilityContext = {
    selectionMode: resolution.selectionMode,
    hasAreaOfEffect: Boolean(resolution.areaOfEffect),
    proximityKind: resolution.target?.proximity.kind,
    targetKind: resolution.target?.kind,
  }
  resolution.effects.forEach((effect, effectIndex) => {
    if (!isResolutionEffectKind(effect.kind)) return
    if (isEffectKindAllowedForTarget(effect.kind, targetCompatibilityContext)) return

    addCustomRefinementIssue(
      ctx,
      resolutionValidationMessages.effectKindIncompatibleWithTarget({
        kind: effect.kind,
        targetKind: resolution.target?.kind ?? 'creature',
      }),
      ['effects', effectIndex, 'kind'],
    )
  })

  if (!resolution.outcomes.some(hasMeaningfulOutcomeContent)) {
    addCustomRefinementIssue(
      ctx,
      resolutionValidationMessages.resolutionRequiresMeaningfulOutcome(),
      ['outcomes'],
    )
  }

  const outcomeResults = resolution.outcomes.map((outcome) => outcome.result)
  const uniqueOutcomeResults = new Set(outcomeResults)
  if (uniqueOutcomeResults.size !== outcomeResults.length) {
    addCustomRefinementIssue(ctx, resolutionValidationMessages.duplicateOutcomeResult(), [
      'outcomes',
    ])
  }

  const allowedResults = getAllowedOutcomeResultsForMethod(resolution.method)
  const failedSaveOutcome = resolution.outcomes.find((outcome) => outcome.result === 'failed-save')
  const firstFailureConditionIds = new Set(
    (failedSaveOutcome?.effects ?? [])
      .filter((effect): effect is OrderedConditionEffect => effect.kind === 'condition')
      .map((effect) => effect.conditionId),
  )

  resolution.outcomes.forEach((outcome, outcomeIndex) => {
    if (!allowedResults.includes(outcome.result)) {
      addCustomRefinementIssue(
        ctx,
        resolutionValidationMessages.outcomeResultNotAllowedForMethod({
          result: outcome.result,
        }),
        ['outcomes', outcomeIndex, 'result'],
      )
    }

    for (const list of outcomeEffectLists(outcome)) {
      validateOutcomeEffectList(outcomeIndex, list.effects, list.path, effectById, ctx, options)
    }

    if (outcome.repeatSave && outcome.result !== 'failed-save') {
      addCustomRefinementIssue(ctx, resolutionValidationMessages.repeatSaveOnlyOnFailedSave(), [
        'outcomes',
        outcomeIndex,
        'repeatSave',
      ])
    }

    outcome.repeatSave?.secondFailure.effects?.forEach((effect, effectIndex) => {
      if (effect.kind !== 'condition' || !effect.replacesConditionId) return
      if (!firstFailureConditionIds.has(effect.replacesConditionId)) {
        addCustomRefinementIssue(
          ctx,
          resolutionValidationMessages.invalidConditionReplacementReference({
            conditionId: effect.replacesConditionId,
          }),
          [
            'outcomes',
            outcomeIndex,
            'repeatSave',
            'secondFailure',
            'effects',
            effectIndex,
            'replacesConditionId',
          ],
        )
      }
    })
  })
}

/** Publish-only: repeat-save must include a meaningful second failure tier. */
export function refineRepeatSaveSecondFailureForPublish(
  resolution: EffectResolutionValidationInput,
  ctx: z.RefinementCtx,
): void {
  resolution.outcomes.forEach((outcome, outcomeIndex) => {
    if (
      outcome.repeatSave &&
      !hasMeaningfulRepeatSaveSecondFailure(outcome.repeatSave.secondFailure)
    ) {
      addCustomRefinementIssue(
        ctx,
        resolutionValidationMessages.repeatSaveRequiresSecondFailure(),
        ['outcomes', outcomeIndex, 'repeatSave', 'secondFailure'],
      )
    }
  })
}

export const effectResolutionSchema = buildResolutionPublishEnvelope(effectResolutionMethodSchema)

export type EffectResolution = z.infer<typeof effectResolutionSchema>

const savingThrowResolutionPublishSchema = buildResolutionPublishEnvelope(
  resolutionSavingThrowMethodSchema,
)

export const savingThrowResolutionSchema = savingThrowResolutionPublishSchema.brand(
  'SavingThrowResolutionPublish',
)

export type SavingThrowResolution = z.infer<typeof savingThrowResolutionPublishSchema>

const savingThrowResolutionDraftObjectSchemaBranded = buildResolutionDraftEnvelope()

export const savingThrowResolutionDraftSchema = savingThrowResolutionDraftObjectSchemaBranded.brand(
  'SavingThrowResolutionDraft',
)

export type SavingThrowResolutionDraft = z.infer<
  typeof savingThrowResolutionDraftObjectSchemaBranded
>

/** Envelope fields shared by spell resolution and monster saving-throw actions. */
export type ResolutionEnvelopeBase = Omit<EffectResolution, 'method'>

type ResolutionAttackMethod = { kind: 'attack'; attackType: string }

/** Formatter input. Attack methods use the spell adapter vocabulary at format time. */
export type ResolutionFormatInput = ResolutionEnvelopeBase & {
  method: EffectResolutionMethod | ResolutionAttackMethod
}

export const RESOLUTION_PRIMARY_DAMAGE_EFFECT_ID = resolutionEffectIdSchema.parse('damage')

export const RESOLUTION_PRIMARY_HEALING_EFFECT_ID = resolutionEffectIdSchema.parse('healing')

export const RESOLUTION_PRIMARY_TEMPORARY_HIT_POINTS_EFFECT_ID =
  resolutionEffectIdSchema.parse('temporary-hit-points')
