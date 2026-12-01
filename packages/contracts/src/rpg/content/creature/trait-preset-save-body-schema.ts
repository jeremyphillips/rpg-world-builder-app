import { z } from 'zod'

import { addCustomRefinementIssue } from '../../../lib/add-custom-refinement-issue'
import { overlayOrderedList, overlayRestoreIdRows } from '../lib/system-overlay/overlay-presets'
import {
  resolutionDamageEffectSchema,
  resolutionOutcomeSchema,
  resolutionSavingThrowMethodSchema,
  type ResolutionEffect,
  type ResolutionOutcome,
} from '../lib/resolution/schema'
import type { ResolutionOutcomeResult } from '../../vocab/resolution'
import { refineSaveDamageLinkage } from '../lib/resolution/save-damage-linkage'
import { fixedSaveDcSchema } from '../lib/saving-throw/schema'
import { abilitySchema } from '../../vocab/ability'
import { hasMeaningfulOutcomeContent } from '../lib/resolution/outcome-slots'
import { areaGeometrySchema, completeAreaGeometry } from '../../primitives/area-geometry'
import {
  refineRequirementsForTargetKind,
  resolutionTargetRequirementsSchema,
} from '../lib/resolution/target-requirements'

/** Saving throw ability for trait save bodies — same field as monster save method. */
export const traitPresetSaveAbilitySchema = resolutionSavingThrowMethodSchema.shape.ability

export const traitPresetSaveDcSchema = fixedSaveDcSchema

export const traitPresetSaveDamageEffectsSchema = overlayRestoreIdRows(resolutionDamageEffectSchema)

export const traitPresetSaveOutcomesSchema = overlayOrderedList(resolutionOutcomeSchema)

/** Nested mechanical save payload on trait presets (e.g. death burst). */
export const traitPresetSaveBodyPublishSchema = z.object({
  saveAbility: traitPresetSaveAbilitySchema,
  dc: traitPresetSaveDcSchema,
  areaOfEffect: areaGeometrySchema,
  occupantRequirements: resolutionTargetRequirementsSchema.optional(),
  effects: traitPresetSaveDamageEffectsSchema.min(1),
  outcomes: traitPresetSaveOutcomesSchema.min(1),
})

export const traitPresetSaveBodyDraftSchema = z.object({
  saveAbility: traitPresetSaveAbilitySchema.optional(),
  dc: z.number().optional(),
  areaOfEffect: z.unknown().optional(),
  occupantRequirements: z.unknown().optional(),
  effects: z.unknown().optional(),
  outcomes: z.unknown().optional(),
})

const TRAIT_SAVE_OUTCOME_RESULTS = new Set([
  'failed-save',
  'successful-save',
  'failed-or-successful-save',
])

export function refineTraitPresetSaveDamageEffectsOnly(
  effects: readonly { kind: string }[],
  ctx: z.RefinementCtx,
  pathPrefix: (string | number)[] = [],
): void {
  effects.forEach((effect, index) => {
    if (effect.kind === 'damage') return
    addCustomRefinementIssue(ctx, 'Trait save bodies can only deal damage.', [
      ...pathPrefix,
      'effects',
      index,
      'kind',
    ])
  })
}

export function refineTraitPresetSaveOutcomesForPublish(
  outcomes: readonly { result: ResolutionOutcomeResult }[],
  ctx: z.RefinementCtx,
  pathPrefix: (string | number)[] = [],
): void {
  outcomes.forEach((outcome, index) => {
    if (TRAIT_SAVE_OUTCOME_RESULTS.has(outcome.result)) return
    addCustomRefinementIssue(ctx, 'Saving throw outcomes must be a failed or successful save.', [
      ...pathPrefix,
      'outcomes',
      index,
      'result',
    ])
  })
  const failed = outcomes.find((outcome) => outcome.result === 'failed-save')
  const success = outcomes.find((outcome) => outcome.result === 'successful-save')
  if (!failed || !success) {
    addCustomRefinementIssue(ctx, 'Saving throw needs failed and successful outcomes.', [
      ...pathPrefix,
      'outcomes',
    ])
  }
}

export function refineTraitPresetSaveBodyForPublish(
  body: {
    saveAbility?: z.infer<typeof abilitySchema>
    dc?: number
    areaOfEffect?: unknown
    occupantRequirements?: z.infer<typeof resolutionTargetRequirementsSchema>
    effects: readonly ResolutionEffect[]
    outcomes: readonly ResolutionOutcome[]
  },
  ctx: z.RefinementCtx,
  pathPrefix: (string | number)[] = [],
): void {
  if (!body.saveAbility) {
    addCustomRefinementIssue(ctx, 'Saving throw ability is required.', [
      ...pathPrefix,
      'saveAbility',
    ])
  }
  if (body.dc === undefined) {
    addCustomRefinementIssue(ctx, 'Save DC is required.', [...pathPrefix, 'dc'])
  }
  if (!completeAreaGeometry(body.areaOfEffect)) {
    addCustomRefinementIssue(ctx, 'Area is required.', [...pathPrefix, 'areaOfEffect'])
  }
  if (body.effects.length === 0) {
    addCustomRefinementIssue(ctx, 'At least one damage effect is required.', [
      ...pathPrefix,
      'effects',
    ])
  }
  refineTraitPresetSaveDamageEffectsOnly(body.effects, ctx, pathPrefix)
  refineTraitPresetSaveOutcomesForPublish(body.outcomes, ctx, pathPrefix)
  const failed = body.outcomes.find((outcome) => outcome.result === 'failed-save')
  if (!failed || !hasMeaningfulOutcomeContent(failed)) {
    addCustomRefinementIssue(ctx, 'Failed save damage is required.', [...pathPrefix, 'outcomes'])
  }
  refineSaveDamageLinkage(body, ctx, pathPrefix)
  if (body.occupantRequirements?.length) {
    refineRequirementsForTargetKind('creature', body.occupantRequirements, ctx, [
      ...pathPrefix,
      'occupantRequirements',
    ])
  }
}
