import { z } from 'zod'

import {
  amphibiousnessDraftSchema,
  amphibiousnessSchema,
  damageAbsorptionDraftSchema,
  damageAbsorptionSchema,
  damageAuraDraftSchema,
  damageAuraSchema,
  deathBurstDraftSchema,
  deathBurstSchema,
  elementalFormDraftSchema,
  elementalFormSchema,
  flexibleFormDraftSchema,
  flexibleFormSchema,
  grappleDamageDraftSchema,
  grappleDamageSchema,
} from './trait-preset-config-schemas'

type ZodLike = {
  def: {
    type: string
    innerType?: ZodLike
    out?: ZodLike
    schema?: ZodLike
  }
}

function asZod(schema: z.ZodType): ZodLike {
  return schema as unknown as ZodLike
}

function underlyingObject(schema: z.ZodType): z.ZodObject<z.ZodRawShape> | undefined {
  let current = asZod(schema)
  for (let guard = 0; guard < 16; guard += 1) {
    if (current.def.type === 'object') {
      return schema as z.ZodObject<z.ZodRawShape>
    }
    const next =
      current.def.innerType ??
      (current.def.type === 'pipe' ? current.def.out : undefined) ??
      (current.def.type === 'transform' ? current.def.schema : undefined)
    if (!next) return undefined
    current = next
  }
  return undefined
}

function shapeSubset(
  shape: Record<string, z.ZodType>,
  fields: Record<string, true>,
): Record<string, z.ZodType> {
  const subset: Record<string, z.ZodType> = {}
  for (const key of Object.keys(fields)) {
    const field = shape[key]
    if (!field) {
      throw new Error(`Trait preset schema is missing mechanical field "${key}".`)
    }
    subset[key] = field
  }
  return subset
}

function pickTraitPresetMechanicalSchemas(
  publishSchema: z.ZodType,
  draftSchema: z.ZodType,
  fields: Record<string, true>,
): { publishSchema: z.ZodType; draftSchema: z.ZodType } {
  const publishObject = underlyingObject(publishSchema)
  const draftObject = underlyingObject(draftSchema)
  if (!publishObject || !draftObject) {
    throw new Error(
      'Trait preset mechanical subset requires object-shaped publish and draft schemas.',
    )
  }
  return {
    publishSchema: z.object(shapeSubset(publishObject.shape, fields)).strict(),
    draftSchema: z.object(shapeSubset(draftObject.shape, fields)).strict(),
  }
}

const amphibiousnessMechanicalFields = {
  submersionCount: true,
  submersionUnit: true,
} as const

const damageAbsorptionMechanicalFields = {
  damageTypeId: true,
  negateTriggeringDamage: true,
} as const

const damageAuraMechanicalFields = {
  emanationFeet: true,
  timing: true,
  affected: true,
  damageRoll: true,
  damageTypeId: true,
} as const

const flexibleFormMechanicalFields = {
  passageWidth: true,
} as const

const elementalFormMechanicalFields = {
  passageWidth: true,
  occupiedSpace: true,
} as const

const deathBurstMechanicalFields = {
  save: true,
} as const

const grappleDamageMechanicalFields = {
  relationships: true,
  damageRoll: true,
  damageTypeId: true,
} as const

export const amphibiousnessMechanicalPublish = pickTraitPresetMechanicalSchemas(
  amphibiousnessSchema,
  amphibiousnessDraftSchema,
  amphibiousnessMechanicalFields,
).publishSchema

export const amphibiousnessMechanicalDraft = pickTraitPresetMechanicalSchemas(
  amphibiousnessSchema,
  amphibiousnessDraftSchema,
  amphibiousnessMechanicalFields,
).draftSchema

export const damageAbsorptionMechanicalPublish = pickTraitPresetMechanicalSchemas(
  damageAbsorptionSchema,
  damageAbsorptionDraftSchema,
  damageAbsorptionMechanicalFields,
).publishSchema

export const damageAbsorptionMechanicalDraft = pickTraitPresetMechanicalSchemas(
  damageAbsorptionSchema,
  damageAbsorptionDraftSchema,
  damageAbsorptionMechanicalFields,
).draftSchema

export const damageAuraMechanicalPublish = pickTraitPresetMechanicalSchemas(
  damageAuraSchema,
  damageAuraDraftSchema,
  damageAuraMechanicalFields,
).publishSchema

export const damageAuraMechanicalDraft = pickTraitPresetMechanicalSchemas(
  damageAuraSchema,
  damageAuraDraftSchema,
  damageAuraMechanicalFields,
).draftSchema

export const flexibleFormMechanicalPublish = pickTraitPresetMechanicalSchemas(
  flexibleFormSchema,
  flexibleFormDraftSchema,
  flexibleFormMechanicalFields,
).publishSchema

export const flexibleFormMechanicalDraft = pickTraitPresetMechanicalSchemas(
  flexibleFormSchema,
  flexibleFormDraftSchema,
  flexibleFormMechanicalFields,
).draftSchema

export const elementalFormMechanicalPublish = pickTraitPresetMechanicalSchemas(
  elementalFormSchema,
  elementalFormDraftSchema,
  elementalFormMechanicalFields,
).publishSchema

export const elementalFormMechanicalDraft = pickTraitPresetMechanicalSchemas(
  elementalFormSchema,
  elementalFormDraftSchema,
  elementalFormMechanicalFields,
).draftSchema

export const deathBurstMechanicalPublish = pickTraitPresetMechanicalSchemas(
  deathBurstSchema,
  deathBurstDraftSchema,
  deathBurstMechanicalFields,
).publishSchema

export const deathBurstMechanicalDraft = pickTraitPresetMechanicalSchemas(
  deathBurstSchema,
  deathBurstDraftSchema,
  deathBurstMechanicalFields,
).draftSchema

export const grappleDamageMechanicalPublish = pickTraitPresetMechanicalSchemas(
  grappleDamageSchema,
  grappleDamageDraftSchema,
  grappleDamageMechanicalFields,
).publishSchema

export const grappleDamageMechanicalDraft = pickTraitPresetMechanicalSchemas(
  grappleDamageSchema,
  grappleDamageDraftSchema,
  grappleDamageMechanicalFields,
).draftSchema
