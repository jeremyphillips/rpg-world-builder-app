import { z } from 'zod'

import { addCustomRefinementIssue } from '../../../../../lib/add-custom-refinement-issue'
import { overlayOrderedList } from '../../../lib/system-overlay/overlay-presets'
import { weaponDamageDraftSchema } from '../../../equipment/weapon-variant'
import { rollSchema } from '../../../../primitives/mechanics/roll'
import {
  traitPresetPassageWidthDraftField,
  traitPresetPassageWidthField,
} from './trait-preset-passage-width'
import { damageAuraAffectedSchema } from '../../../../vocab/damage-aura-affected'
import { elementalFormSpaceSchema } from '../../../../vocab/elemental-form-space'
import { grappleDamageRelationshipSchema } from '../../../../vocab/grapple-damage-relationship'
import { traitTurnTimingSchema } from '../../../../vocab/trait-turn-timing'
import { entryProvenanceField } from '../../../../primitives/provenance'
import { damageTypeIdSchema } from '../../../../vocab/damage/vocabulary'
import {
  fearAuraLockedSaveMethodDraftSchema,
  fearAuraLockedSaveMethodPublishSchema,
} from '../../../lib/saving-throw/locked-sentence-save-method-schema'
import { refineSaveHostConstraints } from '../../../lib/resolution/envelope-save/save-host-constraints'
import {
  savingThrowResolutionDraftSchema,
  savingThrowResolutionSchema,
} from '../../../lib/resolution/envelope/schema'
import {
  CREATURE_TRAIT_DURATION_MINUTE_MAX,
  CREATURE_TRAIT_DURATION_UNITS,
  creatureTraitDurationInBounds,
  normalizeCreatureTraitDuration,
  type CreatureTraitDurationUnit,
} from '../../../creature/traits/trait-duration'
import {
  AURA_OF_AUTHORITY_DEFAULT_EMANATION_FEET,
  FEAR_AURA_DEFAULT_DC,
  FEAR_AURA_DEFAULT_EMANATION_FEET,
  FREEZE_DEFAULT_SPEED_REDUCTION_FEET,
  RUNNING_LEAP_DEFAULT_LONG_JUMP_FEET,
  RUNNING_LEAP_DEFAULT_RUNNING_START_FEET,
  TUNNELER_DEFAULT_TUNNEL_DIAMETER_FEET,
  UNDEAD_FORTITUDE_DEFAULT_DC_BONUS,
} from './default-creature-trait-preset-config'

const idField = { id: z.string().min(1) }

const traitPresetNameOverrideSchema = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().min(1).optional(),
)

export const traitPresetNameOverrideField = {
  nameOverride: traitPresetNameOverrideSchema,
}

export const traitPresetMechanicalIdentityFields = {
  familyId: z.string().min(1).optional(),
  recognizedPresetId: z.string().min(1).optional(),
  ...traitPresetNameOverrideField,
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
    definitionId: z.literal('amphibiousness'),
    submersionCount: z.number().int().min(1).max(CREATURE_TRAIT_DURATION_MINUTE_MAX).optional(),
    submersionUnit: durationUnitField.optional(),
    ...traitPresetMechanicalIdentityFields,
    ...entryProvenanceField,
  })
  .superRefine((row, ctx) => {
    refineDurationPair(row.submersionCount, row.submersionUnit, ctx, 'submersionCount')
  })

export const amphibiousnessDraftSchema = z.object({
  ...idField,
  definitionId: z.literal('amphibiousness'),
  submersionCount: z.number().optional(),
  submersionUnit: z.string().optional(),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

export const difficultTerrainAuraSchema = z.object({
  ...idField,
  definitionId: z.literal('difficult-terrain-aura'),
  emanationFeet: feetDistanceField('Emanation distance', 5, 120),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

export const difficultTerrainAuraDraftSchema = z.object({
  ...idField,
  definitionId: z.literal('difficult-terrain-aura'),
  emanationFeet: z.number().optional(),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

export const damageAbsorptionSchema = z.object({
  ...idField,
  definitionId: z.literal('damage-absorption'),
  damageTypeId: damageTypeIdSchema,
  negateTriggeringDamage: z.literal(true).optional(),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

export const damageAbsorptionDraftSchema = z.object({
  ...idField,
  definitionId: z.literal('damage-absorption'),
  damageTypeId: z.string().optional(),
  negateTriggeringDamage: z.boolean().optional(),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

export const runningLeapConfigurableSchema = z.object({
  ...idField,
  definitionId: z.literal('running-leap'),
  runningStartFeet: feetDistanceField(
    'Running start',
    5,
    60,
    RUNNING_LEAP_DEFAULT_RUNNING_START_FEET,
  ),
  longJumpFeet: feetDistanceField(
    'Long Jump distance',
    5,
    120,
    RUNNING_LEAP_DEFAULT_LONG_JUMP_FEET,
  ),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

export const runningLeapConfigurableDraftSchema = z.object({
  ...idField,
  definitionId: z.literal('running-leap'),
  runningStartFeet: z.number().optional(),
  longJumpFeet: z.number().optional(),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

export const tunnelerConfigurableSchema = z.object({
  ...idField,
  definitionId: z.literal('tunneler'),
  tunnelDiameterFeet: feetDistanceField(
    'Tunnel diameter',
    5,
    60,
    TUNNELER_DEFAULT_TUNNEL_DIAMETER_FEET,
  ),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

export const tunnelerConfigurableDraftSchema = z.object({
  ...idField,
  definitionId: z.literal('tunneler'),
  tunnelDiameterFeet: z.number().optional(),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

export const incorporealMovementSchema = z.object({
  ...idField,
  definitionId: z.literal('incorporeal-movement'),
  objectEndDamage: rollSchema.default({ dice: { count: 1, faces: 10 } }),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

export const incorporealMovementDraftSchema = z.object({
  ...idField,
  definitionId: z.literal('incorporeal-movement'),
  objectEndDamage: weaponDamageDraftSchema.optional(),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

export const undeadFortitudeSchema = z.object({
  ...idField,
  definitionId: z.literal('undead-fortitude'),
  dcBonus: z.number().int().min(0).max(30).default(UNDEAD_FORTITUDE_DEFAULT_DC_BONUS),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

export const undeadFortitudeDraftSchema = z.object({
  ...idField,
  definitionId: z.literal('undead-fortitude'),
  dcBonus: z.number().optional(),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

export const freezeSchema = z.object({
  ...idField,
  definitionId: z.literal('freeze'),
  speedReductionFeet: feetDistanceField(
    'Speed reduction',
    5,
    120,
    FREEZE_DEFAULT_SPEED_REDUCTION_FEET,
  ),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

export const freezeDraftSchema = z.object({
  ...idField,
  definitionId: z.literal('freeze'),
  speedReductionFeet: z.number().optional(),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

export const auraOfAuthoritySchema = z.object({
  ...idField,
  definitionId: z.literal('aura-of-authority'),
  emanationFeet: feetDistanceField(
    'Emanation distance',
    5,
    120,
    AURA_OF_AUTHORITY_DEFAULT_EMANATION_FEET,
  ),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

export const auraOfAuthorityDraftSchema = z.object({
  ...idField,
  definitionId: z.literal('aura-of-authority'),
  emanationFeet: z.number().optional(),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

const fearAuraLockedSaveMethodDefault = {
  kind: 'saving-throw',
  ability: 'wis',
  dcSource: { kind: 'fixed', dc: FEAR_AURA_DEFAULT_DC },
} as const

export const fearAuraSchema = z.object({
  ...idField,
  definitionId: z.literal('fear-aura'),
  emanationFeet: feetDistanceField('Emanation distance', 5, 120, FEAR_AURA_DEFAULT_EMANATION_FEET),
  method: fearAuraLockedSaveMethodPublishSchema.default(fearAuraLockedSaveMethodDefault),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

export const fearAuraDraftSchema = z.object({
  ...idField,
  definitionId: z.literal('fear-aura'),
  emanationFeet: z.number().optional(),
  method: fearAuraLockedSaveMethodDraftSchema.optional(),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

export const damageAuraSchema = z.object({
  ...idField,
  definitionId: z.literal('damage-aura'),
  emanationFeet: feetDistanceField('Emanation distance', 5, 120),
  timing: traitTurnTimingSchema,
  affected: damageAuraAffectedSchema,
  damageRoll: rollSchema,
  damageTypeId: damageTypeIdSchema,
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

export const damageAuraDraftSchema = z.object({
  ...idField,
  definitionId: z.literal('damage-aura'),
  emanationFeet: z.number().optional(),
  timing: z.string().optional(),
  affected: z.string().optional(),
  damageRoll: weaponDamageDraftSchema.optional(),
  damageTypeId: z.string().optional(),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

export const grappleDamageSchema = z.object({
  ...idField,
  definitionId: z.literal('grapple-damage'),
  relationships: overlayOrderedList(grappleDamageRelationshipSchema).min(1),
  damageRoll: rollSchema,
  damageTypeId: damageTypeIdSchema,
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

export const grappleDamageDraftSchema = z.object({
  ...idField,
  definitionId: z.literal('grapple-damage'),
  relationships: overlayOrderedList(grappleDamageRelationshipSchema).optional(),
  damageRoll: weaponDamageDraftSchema.optional(),
  damageTypeId: z.string().optional(),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

export const elementalFormSchema = z.object({
  ...idField,
  definitionId: z.literal('elemental-form'),
  passageWidth: traitPresetPassageWidthField,
  occupiedSpace: elementalFormSpaceSchema.default('any'),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

export const elementalFormDraftSchema = z.object({
  ...idField,
  definitionId: z.literal('elemental-form'),
  passageWidth: traitPresetPassageWidthDraftField,
  occupiedSpace: z.string().optional(),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

export const flexibleFormSchema = z.object({
  ...idField,
  definitionId: z.literal('flexible-form'),
  passageWidth: traitPresetPassageWidthField,
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

export const flexibleFormDraftSchema = z.object({
  ...idField,
  definitionId: z.literal('flexible-form'),
  passageWidth: traitPresetPassageWidthDraftField,
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

export const deathBurstSchema = z
  .object({
    ...idField,
    definitionId: z.literal('death-burst'),
    resolution: savingThrowResolutionSchema.optional(),
    ...traitPresetMechanicalIdentityFields,
    ...entryProvenanceField,
  })
  .superRefine((row, ctx) => {
    if (row.resolution !== undefined) {
      refineSaveHostConstraints(
        {
          namespace: 'creature-trait',
          definitionId: 'death-burst',
          familyId: 'death-burst',
          resolution: row.resolution,
        },
        ctx,
        ['resolution'],
      )
    }
  })

export const deathBurstDraftSchema = z.object({
  ...idField,
  definitionId: z.literal('death-burst'),
  resolution: savingThrowResolutionDraftSchema.optional(),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

export function normalizeAmphibiousnessPreset(value: unknown): unknown {
  if (!value || typeof value !== 'object') return value
  const row = value as Record<string, unknown>
  if (row.definitionId !== 'amphibiousness') return value
  const count = row.submersionCount
  const unit = row.submersionUnit
  if (typeof count !== 'number' || (unit !== 'minute' && unit !== 'hour')) return value
  const normalized = normalizeCreatureTraitDuration(count, unit)
  return { ...row, submersionCount: normalized.count, submersionUnit: normalized.unit }
}
