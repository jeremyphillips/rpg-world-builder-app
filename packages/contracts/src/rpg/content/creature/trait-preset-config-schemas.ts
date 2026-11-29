import { z } from 'zod'

import { addCustomRefinementIssue } from '../../../lib/add-custom-refinement-issue'
import { overlayOrderedList } from '../lib/system-overlay/overlay-presets'
import { rollSchema } from '../../primitives/mechanics/roll'
import { positivePassageDistanceSchema } from '../../primitives/units'
import { damageAuraAffectedSchema } from '../../vocab/damage-aura-affected'
import { elementalFormSpaceSchema } from '../../vocab/elemental-form-space'
import { grappleDamageRelationshipSchema } from '../../vocab/grapple-damage-relationship'
import { traitTurnTimingSchema } from '../../vocab/trait-turn-timing'
import { entryProvenanceField } from '../../primitives/provenance'
import { damageTypeIdSchema } from '../../vocab/damage/vocabulary'
import { fixedSaveDcSchema } from '../lib/saving-throw/schema'
import { abilitySchema } from '../../vocab/ability'
import { refineSaveDamageLinkage } from '../lib/resolution/save-damage-linkage'
import {
  refineTraitPresetSaveBodyForPublish,
  refineTraitPresetSaveDamageEffectsOnly,
  traitPresetSaveDamageEffectsSchema,
  traitPresetSaveOutcomesSchema,
} from './trait-preset-save-body-schema'
import {
  CREATURE_TRAIT_DURATION_MINUTE_MAX,
  CREATURE_TRAIT_DURATION_UNITS,
  creatureTraitDurationInBounds,
  normalizeCreatureTraitDuration,
  type CreatureTraitDurationUnit,
} from './trait-duration'

const idField = { id: z.string().min(1) }

const traitPresetNameOverrideSchema = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().min(1).optional(),
)

export const traitPresetNameOverrideField = {
  nameOverride: traitPresetNameOverrideSchema,
}

const feetDistanceField = (label: string, min: number, max: number, defaultValue?: number) => {
  const base = z
    .number({
      error: () => `${label} is required.`,
    })
    .int()
    .min(min, `${label} must be at least ${min}.`)
    .max(max, `${label} cannot exceed ${max}.`)
  return defaultValue !== undefined ? base.default(defaultValue) : base
}

const durationUnitField = z.enum(CREATURE_TRAIT_DURATION_UNITS)

function refineDurationPair(
  count: number | undefined,
  unit: CreatureTraitDurationUnit | undefined,
  ctx: z.RefinementCtx,
  countPath: string,
): void {
  if (count === undefined && unit === undefined) return
  if (count === undefined || unit === undefined) {
    addCustomRefinementIssue(ctx, 'Duration needs both an amount and a unit.', [countPath])
    return
  }
  if (!creatureTraitDurationInBounds(count, unit)) {
    addCustomRefinementIssue(ctx, 'Duration is outside the supported range.', [countPath])
  }
}

export function stripTraitPresetNameOverride(value: unknown): unknown {
  if (!value || typeof value !== 'object') return value
  const row = value as Record<string, unknown>
  if (typeof row.nameOverride === 'string') {
    const trimmed = row.nameOverride.trim()
    return { ...row, nameOverride: trimmed.length > 0 ? trimmed : undefined }
  }
  return value
}

export const amphibiousnessSchema = z
  .object({
    ...idField,
    preset: z.literal('amphibiousness'),
    submersionCount: z.number().int().min(1).max(CREATURE_TRAIT_DURATION_MINUTE_MAX).optional(),
    submersionUnit: durationUnitField.optional(),
    ...traitPresetNameOverrideField,
    ...entryProvenanceField,
  })
  .superRefine((row, ctx) => {
    refineDurationPair(row.submersionCount, row.submersionUnit, ctx, 'submersionCount')
  })

export const amphibiousnessDraftSchema = z.object({
  ...idField,
  preset: z.literal('amphibiousness'),
  submersionCount: z.number().optional(),
  submersionUnit: z.string().optional(),
  ...traitPresetNameOverrideField,
  ...entryProvenanceField,
})

export const difficultTerrainAuraSchema = z.object({
  ...idField,
  preset: z.literal('difficult-terrain-aura'),
  emanationFeet: feetDistanceField('Emanation distance', 5, 120),
  ...traitPresetNameOverrideField,
  ...entryProvenanceField,
})

export const difficultTerrainAuraDraftSchema = z.object({
  ...idField,
  preset: z.literal('difficult-terrain-aura'),
  emanationFeet: z.number().optional(),
  ...traitPresetNameOverrideField,
  ...entryProvenanceField,
})

export const damageAbsorptionSchema = z.object({
  ...idField,
  preset: z.literal('damage-absorption'),
  damageTypeId: damageTypeIdSchema,
  negateTriggeringDamage: z.literal(true).optional(),
  ...traitPresetNameOverrideField,
  ...entryProvenanceField,
})

export const damageAbsorptionDraftSchema = z.object({
  ...idField,
  preset: z.literal('damage-absorption'),
  damageTypeId: z.string().optional(),
  negateTriggeringDamage: z.boolean().optional(),
  ...traitPresetNameOverrideField,
  ...entryProvenanceField,
})

export const runningLeapConfigurableSchema = z.object({
  ...idField,
  preset: z.literal('running-leap'),
  runningStartFeet: feetDistanceField('Running start', 5, 60, 10),
  longJumpFeet: feetDistanceField('Long Jump distance', 5, 120, 25),
  ...traitPresetNameOverrideField,
  ...entryProvenanceField,
})

export const runningLeapConfigurableDraftSchema = z.object({
  ...idField,
  preset: z.literal('running-leap'),
  runningStartFeet: z.number().optional(),
  longJumpFeet: z.number().optional(),
  ...traitPresetNameOverrideField,
  ...entryProvenanceField,
})

export const tunnelerConfigurableSchema = z.object({
  ...idField,
  preset: z.literal('tunneler'),
  tunnelDiameterFeet: feetDistanceField('Tunnel diameter', 5, 60, 10),
  ...traitPresetNameOverrideField,
  ...entryProvenanceField,
})

export const tunnelerConfigurableDraftSchema = z.object({
  ...idField,
  preset: z.literal('tunneler'),
  tunnelDiameterFeet: z.number().optional(),
  ...traitPresetNameOverrideField,
  ...entryProvenanceField,
})

export const incorporealMovementSchema = z.object({
  ...idField,
  preset: z.literal('incorporeal-movement'),
  objectEndDamage: rollSchema.default({ dice: { count: 1, faces: 10 } }),
  ...traitPresetNameOverrideField,
  ...entryProvenanceField,
})

export const incorporealMovementDraftSchema = z.object({
  ...idField,
  preset: z.literal('incorporeal-movement'),
  objectEndDamage: z.unknown().optional(),
  ...traitPresetNameOverrideField,
  ...entryProvenanceField,
})

export const undeadFortitudeSchema = z.object({
  ...idField,
  preset: z.literal('undead-fortitude'),
  dcBonus: z.number().int().min(0).max(30).default(5),
  ...traitPresetNameOverrideField,
  ...entryProvenanceField,
})

export const undeadFortitudeDraftSchema = z.object({
  ...idField,
  preset: z.literal('undead-fortitude'),
  dcBonus: z.number().optional(),
  ...traitPresetNameOverrideField,
  ...entryProvenanceField,
})

export const freezeSchema = z.object({
  ...idField,
  preset: z.literal('freeze'),
  speedReductionFeet: feetDistanceField('Speed reduction', 5, 120, 20),
  ...traitPresetNameOverrideField,
  ...entryProvenanceField,
})

export const freezeDraftSchema = z.object({
  ...idField,
  preset: z.literal('freeze'),
  speedReductionFeet: z.number().optional(),
  ...traitPresetNameOverrideField,
  ...entryProvenanceField,
})

export const auraOfAuthoritySchema = z.object({
  ...idField,
  preset: z.literal('aura-of-authority'),
  emanationFeet: feetDistanceField('Emanation distance', 5, 120, 10),
  ...traitPresetNameOverrideField,
  ...entryProvenanceField,
})

export const auraOfAuthorityDraftSchema = z.object({
  ...idField,
  preset: z.literal('aura-of-authority'),
  emanationFeet: z.number().optional(),
  ...traitPresetNameOverrideField,
  ...entryProvenanceField,
})

export const fearAuraSchema = z.object({
  ...idField,
  preset: z.literal('fear-aura'),
  emanationFeet: feetDistanceField('Emanation distance', 5, 120, 20),
  dc: fixedSaveDcSchema.default(21),
  ...traitPresetNameOverrideField,
  ...entryProvenanceField,
})

export const fearAuraDraftSchema = z.object({
  ...idField,
  preset: z.literal('fear-aura'),
  emanationFeet: z.number().optional(),
  dc: z.number().optional(),
  ...traitPresetNameOverrideField,
  ...entryProvenanceField,
})

export const damageAuraSchema = z.object({
  ...idField,
  preset: z.literal('damage-aura'),
  emanationFeet: feetDistanceField('Emanation distance', 5, 120),
  timing: traitTurnTimingSchema,
  affected: damageAuraAffectedSchema,
  damageRoll: rollSchema,
  damageTypeId: damageTypeIdSchema,
  ...traitPresetNameOverrideField,
  ...entryProvenanceField,
})

export const damageAuraDraftSchema = z.object({
  ...idField,
  preset: z.literal('damage-aura'),
  emanationFeet: z.number().optional(),
  timing: z.string().optional(),
  affected: z.string().optional(),
  damageRoll: z.unknown().optional(),
  damageTypeId: z.string().optional(),
  ...traitPresetNameOverrideField,
  ...entryProvenanceField,
})

export const grappleDamageSchema = z.object({
  ...idField,
  preset: z.literal('grapple-damage'),
  relationships: overlayOrderedList(grappleDamageRelationshipSchema).min(1),
  damageRoll: rollSchema,
  damageTypeId: damageTypeIdSchema,
  ...traitPresetNameOverrideField,
  ...entryProvenanceField,
})

export const grappleDamageDraftSchema = z.object({
  ...idField,
  preset: z.literal('grapple-damage'),
  relationships: overlayOrderedList(grappleDamageRelationshipSchema).optional(),
  damageRoll: z.unknown().optional(),
  damageTypeId: z.string().optional(),
  ...traitPresetNameOverrideField,
  ...entryProvenanceField,
})

export const elementalFormSchema = z.object({
  ...idField,
  preset: z.literal('elemental-form'),
  passageWidth: positivePassageDistanceSchema.default({ value: 1, unit: 'in' }),
  occupiedSpace: elementalFormSpaceSchema.default('any'),
  ...traitPresetNameOverrideField,
  ...entryProvenanceField,
})

export const elementalFormDraftSchema = z.object({
  ...idField,
  preset: z.literal('elemental-form'),
  passageWidth: z.unknown().optional(),
  occupiedSpace: z.string().optional(),
  ...traitPresetNameOverrideField,
  ...entryProvenanceField,
})

export const amorphousConfigurableSchema = z.object({
  ...idField,
  preset: z.literal('amorphous'),
  passageWidth: positivePassageDistanceSchema.default({ value: 1, unit: 'in' }),
  ...traitPresetNameOverrideField,
  ...entryProvenanceField,
})

export const amorphousConfigurableDraftSchema = z.object({
  ...idField,
  preset: z.literal('amorphous'),
  passageWidth: z.unknown().optional(),
  ...traitPresetNameOverrideField,
  ...entryProvenanceField,
})

export const compressionConfigurableSchema = z.object({
  ...idField,
  preset: z.literal('compression'),
  passageWidth: positivePassageDistanceSchema.default({ value: 1, unit: 'in' }),
  ...traitPresetNameOverrideField,
  ...entryProvenanceField,
})

export const compressionConfigurableDraftSchema = z.object({
  ...idField,
  preset: z.literal('compression'),
  passageWidth: z.unknown().optional(),
  ...traitPresetNameOverrideField,
  ...entryProvenanceField,
})

export const deathBurstSchema = z
  .object({
    ...idField,
    preset: z.literal('death-burst'),
    saveAbility: abilitySchema,
    dc: fixedSaveDcSchema,
    emanationFeet: feetDistanceField('Emanation distance', 5, 120),
    effects: traitPresetSaveDamageEffectsSchema.min(1),
    outcomes: traitPresetSaveOutcomesSchema.min(1),
    ...traitPresetNameOverrideField,
    ...entryProvenanceField,
  })
  .superRefine((row, ctx) => refineTraitPresetSaveBodyForPublish(row, ctx))

export const deathBurstDraftSchema = z
  .object({
    ...idField,
    preset: z.literal('death-burst'),
    saveAbility: abilitySchema.optional(),
    dc: z.number().optional(),
    emanationFeet: z.number().optional(),
    effects: z.unknown().optional(),
    outcomes: z.unknown().optional(),
    ...traitPresetNameOverrideField,
    ...entryProvenanceField,
  })
  .superRefine((row, ctx) => {
    const effects = Array.isArray(row.effects) ? row.effects : []
    const outcomes = Array.isArray(row.outcomes) ? row.outcomes : []
    if (effects.length > 0) refineTraitPresetSaveDamageEffectsOnly(effects, ctx)
    if (effects.length > 0 && outcomes.length > 0) {
      refineSaveDamageLinkage({ effects, outcomes }, ctx)
    }
  })

export function normalizeAmphibiousnessPreset(value: unknown): unknown {
  if (!value || typeof value !== 'object') return value
  const row = value as Record<string, unknown>
  if (row.preset !== 'amphibiousness') return value
  const count = row.submersionCount
  const unit = row.submersionUnit
  if (typeof count !== 'number' || (unit !== 'minute' && unit !== 'hour')) return value
  const normalized = normalizeCreatureTraitDuration(count, unit)
  return { ...row, submersionCount: normalized.count, submersionUnit: normalized.unit }
}
