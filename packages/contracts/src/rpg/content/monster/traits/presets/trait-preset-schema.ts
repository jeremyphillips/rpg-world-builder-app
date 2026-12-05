import { z } from 'zod'

import { overlaySlugList } from '../../../lib/system-overlay/overlay-presets'

import { addCustomRefinementIssue } from '../../../../../lib/add-custom-refinement-issue'
import { entryProvenanceField } from '../../../../primitives/provenance'
import {
  CREATURE_TRAIT_VOCABULARY_IDS,
  type CreatureTraitVocabularyId,
} from '../../../../vocab/creature/trait-vocabulary'
import { damageTypeIdSchema } from '../../../../vocab/damage/vocabulary'
import { DEFAULT_FIXED_SAVE_DC, fixedSaveDcSchema } from '../../../lib/saving-throw/schema'
import {
  stenchLockedSaveMethodDraftSchema,
  stenchLockedSaveMethodPublishSchema,
} from '../../../lib/saving-throw/locked-sentence-save-method-schema'
import { CONFIGURABLE_CREATURE_TRAIT_PRESET_IDS } from './trait-presets'
import {
  amphibiousnessDraftSchema,
  amphibiousnessSchema,
  auraOfAuthorityDraftSchema,
  auraOfAuthoritySchema,
  damageAbsorptionDraftSchema,
  damageAbsorptionSchema,
  difficultTerrainAuraDraftSchema,
  difficultTerrainAuraSchema,
  fearAuraDraftSchema,
  fearAuraSchema,
  freezeDraftSchema,
  freezeSchema,
  incorporealMovementDraftSchema,
  incorporealMovementSchema,
  normalizeAmphibiousnessPreset,
  runningLeapConfigurableDraftSchema,
  runningLeapConfigurableSchema,
  stripTraitPresetNameOverride,
  traitPresetMechanicalIdentityFields,
  tunnelerConfigurableDraftSchema,
  tunnelerConfigurableSchema,
  undeadFortitudeDraftSchema,
  undeadFortitudeSchema,
  damageAuraDraftSchema,
  damageAuraSchema,
  grappleDamageDraftSchema,
  grappleDamageSchema,
  elementalFormDraftSchema,
  elementalFormSchema,
  flexibleFormDraftSchema,
  flexibleFormSchema,
  deathBurstDraftSchema,
  deathBurstSchema,
} from './trait-preset-config-schemas'
import {
  CREATURE_TRAIT_DURATION_HOUR_MAX,
  CREATURE_TRAIT_DURATION_MINUTE_MAX,
  CREATURE_TRAIT_DURATION_UNITS,
  creatureTraitDurationInBounds,
  normalizeCreatureTraitDuration,
  type CreatureTraitDurationUnit,
} from '../../../creature/traits/trait-duration'
import { refineTraitPresetIdentityFields } from '../../../creature/traits/trait-identity-refinements'
import {
  BERSERK_DEFAULT_CREATOR_DISTANCE_FEET,
  BERSERK_DEFAULT_PERSUASION_DC,
  BERSERK_DEFAULT_TRIGGER_DIE_FACES,
  BERSERK_DEFAULT_TRIGGER_ON,
  ETHEREAL_SIGHT_DEFAULT_SIGHT_RANGE_FEET,
} from './default-creature-trait-preset-config'

const configurableIds = new Set<string>(CONFIGURABLE_CREATURE_TRAIT_PRESET_IDS)

export const FIXED_CREATURE_TRAIT_PRESET_IDS = CREATURE_TRAIT_VOCABULARY_IDS.filter(
  (id) => !configurableIds.has(id),
) as [CreatureTraitVocabularyId, ...CreatureTraitVocabularyId[]]

const idField = { id: z.string().min(1) }

const fixedPresetSchema = z.object({
  ...idField,
  definitionId: z.enum(FIXED_CREATURE_TRAIT_PRESET_IDS),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

function rangedNumber(label: string, min: number, max: number) {
  return z
    .number({
      error: () => `${label} is required.`,
    })
    .int()
    .min(min, `${label} must be at least ${min}.`)
    .max(max, `${label} cannot exceed ${max}.`)
}

const brightRadiusField = rangedNumber('Bright radius', 5, 120)
const emanationRadiusField = rangedNumber('Emanation radius', 5, 120)
const insightDcField = rangedNumber('Insight DC', 1, 30)
const stenchLockedSaveMethodDefault = {
  kind: 'saving-throw',
  ability: 'con',
  dcSource: { kind: 'fixed', dc: DEFAULT_FIXED_SAVE_DC },
} as const
const attackScopeField = z.enum(['any', 'melee'])
const etherealDirectionField = z.enum(['material-to-ethereal', 'both'])
const mimicrySoundsField = z.enum(
  ['animal-and-humanoid', 'simple-heard'],
  'Choose which sounds it can mimic.',
)
const elementalPlaneField = z.enum(['air', 'fire'])
const longJumpField = z.number().int().min(5).max(60)
const hitPointsField = z.number().int().min(1).max(30)
const durationUnitField = z.enum(CREATURE_TRAIT_DURATION_UNITS)

function durationPairSchema(required: boolean) {
  const count = z.number().int().min(1).max(CREATURE_TRAIT_DURATION_MINUTE_MAX)
  const unit = durationUnitField
  return {
    count: required ? count : count.optional(),
    unit: required ? unit : unit.optional(),
  }
}

function normalizeDurationRow(value: unknown, countKey: string, unitKey: string): unknown {
  if (!value || typeof value !== 'object') return value
  const row = value as Record<string, unknown>
  const count = row[countKey]
  const unit = row[unitKey]
  if (typeof count !== 'number' || (unit !== 'minute' && unit !== 'hour')) return value
  const normalized = normalizeCreatureTraitDuration(count, unit)
  return { ...row, [countKey]: normalized.count, [unitKey]: normalized.unit }
}

function normalizePresetTraitInput(value: unknown): unknown {
  if (!value || typeof value !== 'object') return value
  let row = stripTraitPresetNameOverride(value) as Record<string, unknown>
  if (row.definitionId === 'hold-breath') {
    row = normalizeDurationRow(row, 'count', 'unit') as Record<string, unknown>
  }
  if (row.definitionId === 'water-breathing') {
    row = normalizeDurationRow(row, 'outsideWaterBreathAmount', 'outsideWaterBreathUnit') as Record<
      string,
      unknown
    >
  }
  if (row.definitionId === 'regeneration') {
    row = {
      regeneratesAtZeroHp: false,
      interruptedByDamageTypes: [],
      ...row,
    }
  }
  if (row.definitionId === 'berserk') row = { canBeCalmed: false, ...row }
  if (row.definitionId === 'stench') row = { successImmunity: false, ...row }
  if (row.definitionId === 'damage-absorption' && row.negateTriggeringDamage !== true) {
    const { negateTriggeringDamage: _negate, ...rest } = row
    row = rest
  }
  return normalizeAmphibiousnessPreset(row)
}

function refineDuration(
  count: number | undefined,
  unit: CreatureTraitDurationUnit | undefined,
  ctx: z.RefinementCtx,
  countPath: string,
): void {
  if (count === undefined || unit === undefined) return
  if (!creatureTraitDurationInBounds(count, unit)) {
    addCustomRefinementIssue(ctx, 'Duration is outside the supported range.', [countPath])
    return
  }
  if (unit === 'hour' && count > CREATURE_TRAIT_DURATION_HOUR_MAX) {
    addCustomRefinementIssue(ctx, 'Duration is outside the supported range.', [countPath])
  }
}

const holdBreathSchema = z
  .object({
    ...idField,
    definitionId: z.literal('hold-breath'),
    ...durationPairSchema(true),
    ...traitPresetMechanicalIdentityFields,
    ...entryProvenanceField,
  })
  .superRefine((row, ctx) => refineDuration(row.count, row.unit, ctx, 'count'))

const illuminationSchema = z.object({
  ...idField,
  definitionId: z.literal('illumination'),
  radius: brightRadiusField,
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

const standingLeapSchema = z.object({
  ...idField,
  definitionId: z.literal('standing-leap'),
  longJump: longJumpField,
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

const swarmSchema = z.object({
  ...idField,
  definitionId: z.literal('swarm'),
  noun: z.string().trim().min(1),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

const regenerationSchema = z.object({
  ...idField,
  definitionId: z.literal('regeneration'),
  hitPoints: hitPointsField,
  regeneratesAtZeroHp: z.boolean(),
  interruptedByDamageTypes: overlaySlugList(damageTypeIdSchema),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

const bloodiedFurySchema = z.object({
  ...idField,
  definitionId: z.literal('bloodied-fury'),
  attackScope: attackScopeField,
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

const sightRangeFeetField = rangedNumber('Sight range', 5, 120)

const etherealSightSchema = z.object({
  ...idField,
  definitionId: z.literal('ethereal-sight'),
  direction: etherealDirectionField,
  sightRangeFeet: sightRangeFeetField.default(ETHEREAL_SIGHT_DEFAULT_SIGHT_RANGE_FEET),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

const mimicrySchema = z.object({
  ...idField,
  definitionId: z.literal('mimicry'),
  sounds: mimicrySoundsField,
  insightDc: insightDcField,
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

const berserkSchema = z
  .object({
    ...idField,
    definitionId: z.literal('berserk'),
    canBeCalmed: z.boolean(),
    triggerDieFaces: z.number().int().min(4).max(20).default(BERSERK_DEFAULT_TRIGGER_DIE_FACES),
    triggerOn: z.number().int().min(1).max(20).default(BERSERK_DEFAULT_TRIGGER_ON),
    creatorDistanceFeet: z
      .number()
      .int()
      .min(5)
      .max(120)
      .default(BERSERK_DEFAULT_CREATOR_DISTANCE_FEET),
    persuasionDc: fixedSaveDcSchema.default(BERSERK_DEFAULT_PERSUASION_DC),
    ...traitPresetMechanicalIdentityFields,
    ...entryProvenanceField,
  })
  .superRefine((row, ctx) => {
    if (row.triggerOn > row.triggerDieFaces) {
      addCustomRefinementIssue(ctx, 'Trigger must be a face on the selected check die.', [
        'triggerOn',
      ])
    }
  })

const elementalRestorationSchema = z.object({
  ...idField,
  definitionId: z.literal('elemental-restoration'),
  element: elementalPlaneField,
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

const stenchSchema = z.object({
  ...idField,
  definitionId: z.literal('stench'),
  method: stenchLockedSaveMethodPublishSchema.default(stenchLockedSaveMethodDefault),
  radius: emanationRadiusField,
  successImmunity: z.boolean(),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

const waterBreathingSchema = z
  .object({
    ...idField,
    definitionId: z.literal('water-breathing'),
    outsideWaterBreathAmount: z
      .number()
      .int()
      .min(1)
      .max(CREATURE_TRAIT_DURATION_MINUTE_MAX)
      .optional(),
    outsideWaterBreathUnit: durationUnitField.optional(),
    ...traitPresetMechanicalIdentityFields,
    ...entryProvenanceField,
  })
  .superRefine((row, ctx) => {
    const hasAmount = row.outsideWaterBreathAmount !== undefined
    const hasUnit = row.outsideWaterBreathUnit !== undefined
    if (hasAmount !== hasUnit) {
      addCustomRefinementIssue(ctx, 'Breath-holding duration needs both an amount and a unit.', [
        hasAmount ? 'outsideWaterBreathUnit' : 'outsideWaterBreathAmount',
      ])
      return
    }
    refineDuration(
      row.outsideWaterBreathAmount,
      row.outsideWaterBreathUnit,
      ctx,
      'outsideWaterBreathAmount',
    )
  })

const monsterPresetTraitUnionSchema = z.union([
  fixedPresetSchema,
  holdBreathSchema,
  illuminationSchema,
  standingLeapSchema,
  swarmSchema,
  regenerationSchema,
  waterBreathingSchema,
  bloodiedFurySchema,
  etherealSightSchema,
  mimicrySchema,
  berserkSchema,
  elementalRestorationSchema,
  stenchSchema,
  amphibiousnessSchema,
  difficultTerrainAuraSchema,
  damageAbsorptionSchema,
  runningLeapConfigurableSchema,
  tunnelerConfigurableSchema,
  incorporealMovementSchema,
  undeadFortitudeSchema,
  freezeSchema,
  auraOfAuthoritySchema,
  fearAuraSchema,
  damageAuraSchema,
  grappleDamageSchema,
  elementalFormSchema,
  flexibleFormSchema,
  deathBurstSchema,
])

export const monsterPresetTraitSchema = z
  .preprocess(normalizePresetTraitInput, monsterPresetTraitUnionSchema)
  .superRefine((row, ctx) => refineTraitPresetIdentityFields(row, ctx, []))

const holdBreathDraftSchema = z.object({
  ...idField,
  definitionId: z.literal('hold-breath'),
  ...durationPairSchema(false),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

const illuminationDraftSchema = z.object({
  ...idField,
  definitionId: z.literal('illumination'),
  radius: brightRadiusField.optional(),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

const standingLeapDraftSchema = z.object({
  ...idField,
  definitionId: z.literal('standing-leap'),
  longJump: longJumpField.optional(),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

const swarmDraftSchema = z.object({
  ...idField,
  definitionId: z.literal('swarm'),
  noun: z.string().optional(),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

const regenerationDraftSchema = z.object({
  ...idField,
  definitionId: z.literal('regeneration'),
  hitPoints: hitPointsField.optional(),
  regeneratesAtZeroHp: z.boolean().optional(),
  interruptedByDamageTypes: overlaySlugList(damageTypeIdSchema).optional(),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

const bloodiedFuryDraftSchema = z.object({
  ...idField,
  definitionId: z.literal('bloodied-fury'),
  attackScope: attackScopeField.optional(),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

const etherealSightDraftSchema = z.object({
  ...idField,
  definitionId: z.literal('ethereal-sight'),
  direction: etherealDirectionField.optional(),
  sightRangeFeet: z.number().optional(),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

const mimicryDraftSchema = z.object({
  ...idField,
  definitionId: z.literal('mimicry'),
  sounds: mimicrySoundsField.optional(),
  insightDc: z.number().optional(),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

const berserkDraftSchema = z.object({
  ...idField,
  definitionId: z.literal('berserk'),
  canBeCalmed: z.boolean().optional(),
  triggerDieFaces: z.number().optional(),
  triggerOn: z.number().optional(),
  creatorDistanceFeet: z.number().optional(),
  persuasionDc: z.number().optional(),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

const elementalRestorationDraftSchema = z.object({
  ...idField,
  definitionId: z.literal('elemental-restoration'),
  element: elementalPlaneField.optional(),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

const stenchDraftSchema = z.object({
  ...idField,
  definitionId: z.literal('stench'),
  method: stenchLockedSaveMethodDraftSchema.optional(),
  radius: z.number().optional(),
  successImmunity: z.boolean().optional(),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

const waterBreathingDraftSchema = z.object({
  ...idField,
  definitionId: z.literal('water-breathing'),
  outsideWaterBreathAmount: z.number().optional(),
  outsideWaterBreathUnit: z.string().optional(),
  ...traitPresetMechanicalIdentityFields,
  ...entryProvenanceField,
})

export const monsterPresetTraitDraftSchema = z.union([
  fixedPresetSchema,
  holdBreathDraftSchema,
  illuminationDraftSchema,
  standingLeapDraftSchema,
  swarmDraftSchema,
  regenerationDraftSchema,
  waterBreathingDraftSchema,
  bloodiedFuryDraftSchema,
  etherealSightDraftSchema,
  mimicryDraftSchema,
  berserkDraftSchema,
  elementalRestorationDraftSchema,
  stenchDraftSchema,
  amphibiousnessDraftSchema,
  difficultTerrainAuraDraftSchema,
  damageAbsorptionDraftSchema,
  runningLeapConfigurableDraftSchema,
  tunnelerConfigurableDraftSchema,
  incorporealMovementDraftSchema,
  undeadFortitudeDraftSchema,
  freezeDraftSchema,
  auraOfAuthorityDraftSchema,
  fearAuraDraftSchema,
  damageAuraDraftSchema,
  grappleDamageDraftSchema,
  elementalFormDraftSchema,
  flexibleFormDraftSchema,
  deathBurstDraftSchema,
])

export type MonsterPresetTrait = z.output<typeof monsterPresetTraitSchema>
export type MonsterPresetTraitDraft = z.infer<typeof monsterPresetTraitDraftSchema>
export type MonsterPresetTraitForFormat = MonsterPresetTrait | MonsterPresetTraitDraft

export function parseMonsterPresetTraitForFormat(value: unknown): MonsterPresetTrait | undefined {
  const result = monsterPresetTraitSchema.safeParse(value)
  return result.success ? result.data : undefined
}

export function parseMonsterPresetTraitDraftForFormat(
  value: unknown,
): MonsterPresetTraitDraft | undefined {
  const result = monsterPresetTraitDraftSchema.safeParse(value)
  return result.success ? result.data : undefined
}
